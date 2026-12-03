using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Enforcement;

/// <summary>
/// Blocks web sites by redirecting configured hosts to 127.0.0.1 in the system hosts file.
///
/// This is an MVP implementation. It is simple and effective for many browsers, but:
/// - It requires Administrator rights to write %SystemRoot%\System32\drivers\etc\hosts.
/// - It does not block sites accessed by IP address or DoH.
/// - A production agent should use Windows Filtering Platform or a DNS filter driver.
/// </summary>
public sealed class HostsFileWebBlocker : IWebBlocker
{
    public const string MarkerStart = "# SproutShield child-windows block list BEGIN";
    public const string MarkerEnd = "# SproutShield child-windows block list END";

    private readonly string _hostsPath;
    private readonly ILogger<HostsFileWebBlocker> _logger;

    public HostsFileWebBlocker(ILogger<HostsFileWebBlocker> logger)
        : this(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "drivers", "etc", "hosts"), logger)
    {
    }

    public HostsFileWebBlocker(string hostsPath, ILogger<HostsFileWebBlocker> logger)
    {
        _hostsPath = hostsPath ?? throw new ArgumentNullException(nameof(hostsPath));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public bool IsAvailable => OperatingSystem.IsWindows();

    public EnforcementResult ApplyRules(IReadOnlyList<WebRule> rules)
    {
        if (!IsAvailable)
            throw new PlatformNotSupportedException("Hosts file blocking is only implemented on Windows.");

        var result = new EnforcementResult { RulesEvaluated = rules.Count };
        var blockedHosts = rules
            .Where(r => string.Equals(r.Action, "block", StringComparison.OrdinalIgnoreCase))
            .Select(r => NormalizeHost(r.Host))
            .Where(h => !string.IsNullOrWhiteSpace(h))
            .SelectMany(ExpandHostVariants)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(h => h, StringComparer.OrdinalIgnoreCase)
            .ToList();

        try
        {
            var content = File.Exists(_hostsPath) ? File.ReadAllText(_hostsPath) : string.Empty;
            var updated = ReplaceManagedSection(content, blockedHosts);

            if (!updated.Equals(content, StringComparison.Ordinal))
            {
                File.WriteAllText(_hostsPath, updated, Encoding.UTF8);
                result.ActionsTaken = blockedHosts.Count;
                result.Messages.Add($"Updated hosts file with {blockedHosts.Count} blocked hosts");
                _logger.LogInformation("Hosts file updated with {Count} blocked hosts", blockedHosts.Count);
            }
            else
            {
                result.Messages.Add("Hosts file unchanged");
            }
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogError(ex, "Cannot write hosts file. Ensure the agent runs as Administrator.");
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to update hosts file.");
            throw;
        }

        return result;
    }

    internal static string ReplaceManagedSection(string content, IReadOnlyList<string> blockedHosts)
    {
        var pattern = Regex.Escape(MarkerStart) + ".*?" + Regex.Escape(MarkerEnd);
        var withoutSection = Regex.Replace(content, pattern, string.Empty, RegexOptions.Singleline);

        if (blockedHosts.Count == 0)
            return withoutSection.TrimEnd() + Environment.NewLine;

        var builder = new StringBuilder();
        builder.Append(withoutSection.TrimEnd());
        builder.AppendLine();
        builder.AppendLine(MarkerStart);
        builder.AppendLine("# Managed by SproutShield. Do not edit between the markers.");

        foreach (var host in blockedHosts)
        {
            builder.Append("127.0.0.1 ");
            builder.AppendLine(host);
            builder.Append("::1 ");
            builder.AppendLine(host);
        }

        builder.AppendLine(MarkerEnd);
        return builder.ToString();
    }

    internal static IEnumerable<string> ExpandHostVariants(string host)
    {
        yield return host;
        // Also block www.<domain> for bare domains (e.g. example.com -> www.example.com)
        if (!host.StartsWith("www.", StringComparison.OrdinalIgnoreCase) &&
            host.Contains('.') &&
            !System.Net.IPAddress.TryParse(host, out _))
        {
            yield return "www." + host;
        }
    }

    private static string NormalizeHost(string host)
    {
        if (string.IsNullOrWhiteSpace(host))
            return string.Empty;

        var trimmed = host.Trim().ToLowerInvariant();
        if (trimmed.StartsWith("http://", StringComparison.Ordinal))
            trimmed = trimmed[7..];
        if (trimmed.StartsWith("https://", StringComparison.Ordinal))
            trimmed = trimmed[8..];

        var slash = trimmed.IndexOf('/');
        if (slash >= 0)
            trimmed = trimmed[..slash];

        return trimmed.Trim();
    }
}
