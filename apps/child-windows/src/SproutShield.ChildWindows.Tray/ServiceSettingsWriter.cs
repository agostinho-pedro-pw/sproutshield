using System.Diagnostics;
using System.IO;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Win32;

namespace SproutShield.ChildWindows.Tray;

/// <summary>
/// Writes the server URL into the installed Windows Service's appsettings.json
/// so the tray app and service use the same backend endpoint.
/// </summary>
public sealed class ServiceSettingsWriter
{
    private const string ServiceName = "SproutShieldChild";
    private const string DefaultRelativePath = @"SproutShield\ChildAgent\appsettings.json";

    public bool TryUpdateBaseUrl(string baseUrl, out string message)
    {
        var path = FindAppsettingsPath();
        if (path is null)
        {
            message = "Could not find the service appsettings.json. The service may not be installed yet.";
            return false;
        }

        try
        {
            var json = File.ReadAllText(path);
            var node = JsonNode.Parse(json) ?? new JsonObject();
            var sproutShield = node["SproutShield"] ?? new JsonObject();
            sproutShield["BaseUrl"] = baseUrl;
            node["SproutShield"] = sproutShield;

            var options = new JsonSerializerOptions { WriteIndented = true };
            File.WriteAllText(path, node.ToJsonString(options));

            message = "Service configuration updated.";
            return true;
        }
        catch (UnauthorizedAccessException)
        {
            message = $"Cannot write to {path}. Restart the tray app as Administrator to update the service URL.";
            return false;
        }
        catch (Exception ex)
        {
            message = $"Failed to update service configuration: {ex.Message}";
            return false;
        }
    }

    public bool TryRestartService(out string message)
    {
        try
        {
            StopService();
            StartService();
            message = "Service restarted.";
            return true;
        }
        catch (Exception ex)
        {
            message = ex.Message;
            return false;
        }
    }

    private static string? FindAppsettingsPath()
    {
        // 1. Check alongside the tray executable (Service and Tray share the install folder).
        var localCandidate = Path.Combine(AppContext.BaseDirectory, "appsettings.json");
        if (File.Exists(localCandidate))
            return localCandidate;

        // 2. Try to locate the service binary from the registry and derive appsettings.json.
        try
        {
            using var key = Registry.LocalMachine.OpenSubKey($@"SYSTEM\CurrentControlSet\Services\{ServiceName}");
            var imagePath = key?.GetValue("ImagePath") as string;
            if (!string.IsNullOrWhiteSpace(imagePath))
            {
                var binaryPath = ExtractExecutablePath(imagePath);
                var directory = Path.GetDirectoryName(binaryPath);
                if (!string.IsNullOrEmpty(directory))
                {
                    var candidate = Path.Combine(directory, "appsettings.json");
                    if (File.Exists(candidate))
                        return candidate;
                }
            }
        }
        catch
        {
            // Fall back to default paths.
        }

        // 3. Fallback to Program Files and Program Files (x86) locations.
        foreach (var specialFolder in new[] { Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.ProgramFilesX86 })
        {
            var baseDir = Environment.GetFolderPath(specialFolder);
            if (string.IsNullOrEmpty(baseDir))
                continue;
            var candidate = Path.Combine(baseDir, DefaultRelativePath);
            if (File.Exists(candidate))
                return candidate;
        }

        return null;
    }

    internal static string ExtractExecutablePath(string imagePath)
    {
        var trimmed = imagePath.Trim();
        if (trimmed.StartsWith('"'))
        {
            var endQuote = trimmed.IndexOf('"', 1);
            if (endQuote > 1)
                return trimmed[1..endQuote];
            return trimmed.Trim('"');
        }

        var exeIdx = trimmed.IndexOf(".exe", StringComparison.OrdinalIgnoreCase);
        if (exeIdx > 0)
            return trimmed[..(exeIdx + 4)];

        return trimmed.Split(' ')[0];
    }

    private static void StopService()
    {
        RunSc($"stop {ServiceName}");
        // Give the service a moment to stop.
        Thread.Sleep(1500);
    }

    private static void StartService()
    {
        RunSc($"start {ServiceName}");
    }

    private static void RunSc(string arguments)
    {
        var psi = new ProcessStartInfo
        {
            FileName = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "sc.exe"),
            Arguments = arguments,
            Verb = "runas",
            UseShellExecute = true,
            WindowStyle = ProcessWindowStyle.Hidden,
        };

        using var process = Process.Start(psi) ?? throw new InvalidOperationException("Failed to start sc.exe.");
        process.WaitForExit();

        if (process.ExitCode != 0 && process.ExitCode != 1062) // 1062 = service not started
        {
            throw new InvalidOperationException($"sc.exe exited with code {process.ExitCode}. Try running the tray app as Administrator.");
        }
    }
}
