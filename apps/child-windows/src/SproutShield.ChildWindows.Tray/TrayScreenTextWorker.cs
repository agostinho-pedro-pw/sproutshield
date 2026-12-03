using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Threading;
using Microsoft.Extensions.Logging;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.ML;
using SproutShield.ChildWindows.Core.Models;
using SproutShield.ChildWindows.Core.Reporting;
using SproutShield.ChildWindows.Core.Security;

namespace SproutShield.ChildWindows.Tray;

/// <summary>
/// Runs inside the user session and periodically captures on-screen text
/// (via UI Automation) for on-device risk analysis.
/// </summary>
public sealed class TrayScreenTextWorker : IDisposable
{
    private readonly TextRiskAnalyzer? _analyzer;
    private readonly IScreenTextSource _textSource;
    private readonly IAlertReporter _alertReporter;
    private readonly DebugLogService _debugLog;
    private readonly ISproutShieldApiClient _apiClient;
    private readonly ICredentialStore _credentialStore;
    private readonly ILogger<TrayScreenTextWorker>? _logger;
    private readonly DispatcherTimer _timer;
    private string _lastFingerprint = string.Empty;
    private int _ticksUntilPolicySync;
    private Policy _policy = new();

    public TrayScreenTextWorker(
        TextRiskAnalyzer? analyzer,
        IScreenTextSource textSource,
        IAlertReporter alertReporter,
        DebugLogService debugLog,
        ISproutShieldApiClient apiClient,
        ICredentialStore credentialStore,
        ILogger<TrayScreenTextWorker>? logger = null)
    {
        _analyzer = analyzer;
        _textSource = textSource;
        _alertReporter = alertReporter;
        _debugLog = debugLog;
        _apiClient = apiClient;
        _credentialStore = credentialStore;
        _logger = logger;
        _timer = new DispatcherTimer(
            TimeSpan.FromSeconds(5),
            DispatcherPriority.Background,
            async (_, _) => await OnTickAsync(),
            Dispatcher.CurrentDispatcher);
    }

    public void Start() => _timer.Start();

    private async Task OnTickAsync()
    {
        try
        {
            if (_analyzer is null)
                return;

            if (--_ticksUntilPolicySync <= 0)
            {
                _ticksUntilPolicySync = 6; // sync every ~30 seconds
                await SyncPolicyAsync();
            }

            if (!_policy.MlSettings.ScreenTextAnalysisEnabled)
            {
                _debugLog.Log("(none)", string.Empty, null, null, null, null, false, "Screen text analysis disabled by policy");
                return;
            }

            var snapshot = await _textSource.CaptureAsync();

            if (snapshot is null || string.IsNullOrWhiteSpace(snapshot.Text))
            {
                _debugLog.Log("(none)", string.Empty, null, null, null, null, false, "No text captured");
                return;
            }

            if (!_policy.ShouldScanSource(snapshot.Source))
            {
                _debugLog.Log(snapshot.Source, snapshot.Text, null, null, null, null, false, "Source excluded by policy scan mode");
                return;
            }

            // Don't scan the tray app's own UI — it creates noise from the analysis/pairing text.
            if (string.Equals(snapshot.Source, "SproutShield.ChildWindows.Tray", StringComparison.OrdinalIgnoreCase))
            {
                _debugLog.Log(snapshot.Source, snapshot.Text, null, null, null, null, false, "Ignored own UI");
                return;
            }

            var fingerprint = Fingerprint(snapshot.Text);
            if (fingerprint == _lastFingerprint)
            {
                _debugLog.Log(snapshot.Source, snapshot.Text, null, null, null, null, false, "Duplicate fingerprint");
                return;
            }
            _lastFingerprint = fingerprint;

            var result = await Task.Run(() => _analyzer.Analyze(snapshot.Text));
            if (result is null)
            {
                _debugLog.Log(snapshot.Source, snapshot.Text, null, "none", null, null, false, "No risk detected");
                return;
            }

            if (result.Severity is not ("high" or "review"))
            {
                _debugLog.Log(snapshot.Source, snapshot.Text, result.Category, result.Severity, result.Confidence, result.Ms, false, "Below alert threshold");
                return;
            }

            await _alertReporter.ReportAsync(new AlertPayload
            {
                Category = result.Category,
                Severity = result.Severity,
                Summary = $"{char.ToUpperInvariant(result.Category[0])}{result.Category[1..]} detected in {snapshot.Source}",
                Details = $"Confidence: {result.Confidence * 100:F1}%, inference: {result.Ms}ms, fingerprint: {fingerprint}",
                Confidence = result.Confidence,
            });
            _debugLog.Log(snapshot.Source, snapshot.Text, result.Category, result.Severity, result.Confidence, result.Ms, true, $"Alert sent; fingerprint={fingerprint}");
        }
        catch (Exception ex)
        {
            _logger?.LogWarning(ex, "Tray screen text analysis failed");
        }
    }

    private static string Fingerprint(string text)
    {
        var normalized = text.ToLowerInvariant();
        normalized = Regex.Replace(normalized, @"\s+", " ").Trim();
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(normalized));
        return Convert.ToHexString(hash)[..16];
    }

    public void Dispose() => _timer.Stop();

    private async Task SyncPolicyAsync()
    {
        try
        {
            var credentials = await _credentialStore.LoadAsync();
            if (credentials is null)
                return;

            _apiClient.SetAccessToken(credentials.AccessToken);
            var policy = await _apiClient.GetPolicyAsync(credentials.DeviceId);
            _policy = policy;

            var intervalSeconds = Math.Max(1, policy.MlSettings.ScanIntervalSeconds);
            var interval = TimeSpan.FromSeconds(intervalSeconds);
            if (_timer.Interval != interval)
                _timer.Interval = interval;

            if (_analyzer is not null)
                _analyzer.MinRisk = policy.MlSettings.RiskThreshold;
        }
        catch (Exception ex)
        {
            _logger?.LogWarning(ex, "Policy sync failed");
        }
    }
}
