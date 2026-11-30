using System.Diagnostics;
using System.Diagnostics.CodeAnalysis;
using Microsoft.Extensions.Logging;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Enforcement;

/// <summary>
/// Blocks processes by executable name. This is an MVP implementation.
///
/// Production hardening should:
/// - Run with sufficient privilege to terminate protected processes.
/// - Use a kernel driver or WFP callout to prevent process start.
/// - Apply time-based and location-based conditions.
/// - Rate-limit scans to avoid CPU churn.
/// </summary>
public sealed class ProcessAppBlocker : IAppBlocker
{
    private readonly ILogger<ProcessAppBlocker> _logger;
    private readonly HashSet<string> _blockedProcesses = new(StringComparer.OrdinalIgnoreCase);

    public ProcessAppBlocker(ILogger<ProcessAppBlocker> logger)
    {
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public bool IsAvailable => OperatingSystem.IsWindows();

    public EnforcementResult Enforce(IReadOnlyList<AppRule> rules)
    {
        if (!IsAvailable)
            throw new PlatformNotSupportedException("Process blocking is only implemented on Windows.");

        var result = new EnforcementResult();
        var blockedExecutables = rules
            .Where(r => string.Equals(r.Action, "block", StringComparison.OrdinalIgnoreCase))
            .Select(r => NormalizeExecutable(r.Executable))
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        result.RulesEvaluated = rules.Count;

        lock (_blockedProcesses)
        {
            _blockedProcesses.Clear();
            foreach (var exe in blockedExecutables)
                _blockedProcesses.Add(exe);
        }

        if (_blockedProcesses.Count == 0)
            return result;

        var candidates = Process.GetProcesses()
            .Select(p => new { Process = p, Name = SafeGetProcessName(p) })
            .Where(x => _blockedProcesses.Contains(x.Name))
            .ToList();

        foreach (var candidate in candidates)
        {
            try
            {
                _logger.LogInformation("Terminating blocked process {ProcessName} ({ProcessId})",
                    candidate.Name,
                    candidate.Process.Id);

                candidate.Process.Kill(entireProcessTree: true);
                result.ActionsTaken++;
                result.Messages.Add($"Terminated {candidate.Name}");
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to terminate process {ProcessName}", candidate.Name);
            }
            finally
            {
                candidate.Process.Dispose();
            }
        }

        return result;
    }

    private static string SafeGetProcessName(Process process)
    {
        try
        {
            return process.ProcessName;
        }
        catch
        {
            return string.Empty;
        }
    }

    private static string NormalizeExecutable(string executable)
    {
        if (string.IsNullOrWhiteSpace(executable))
            return string.Empty;

        var trimmed = executable.Trim();
        return trimmed.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)
            ? trimmed[..^4]
            : trimmed;
    }
}
