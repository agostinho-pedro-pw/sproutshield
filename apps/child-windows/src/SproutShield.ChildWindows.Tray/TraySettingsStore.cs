using System.IO;
using System.Text.Json;
using System.Text.Json.Nodes;
using SproutShield.ChildWindows.Core.Configuration;

namespace SproutShield.ChildWindows.Tray;

/// <summary>
/// Persistent tray app settings stored in %PROGRAMDATA%\SproutShield\child-windows\settings.json
/// so all Windows user accounts on the PC (parent admin setup and child standard account)
/// share the same ServerUrl.
/// </summary>
public sealed class TraySettingsStore
{
    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };
    private readonly string _path;

    public TraySettingsStore(string path)
    {
        _path = path ?? throw new ArgumentNullException(nameof(path));
    }

    public static TraySettingsStore Default()
    {
        SharedStoragePaths.MigrateFromLocalAppData("settings.json");
        return new TraySettingsStore(SharedStoragePaths.SettingsFilePath);
    }

    public TraySettings Load()
    {
        if (!File.Exists(_path))
            return new TraySettings { ServerUrl = ReadServiceBaseUrlFallback() ?? "http://localhost:8000" };

        try
        {
            var json = File.ReadAllText(_path);
            return JsonSerializer.Deserialize<TraySettings>(json, JsonOptions) ?? new TraySettings();
        }
        catch
        {
            return new TraySettings();
        }
    }

    private static string? ReadServiceBaseUrlFallback()
    {
        try
        {
            var path = Path.Combine(AppContext.BaseDirectory, "appsettings.json");
            if (!File.Exists(path))
                return null;
            var node = JsonNode.Parse(File.ReadAllText(path));
            var url = node?["SproutShield"]?["BaseUrl"]?.GetValue<string>();
            return string.IsNullOrWhiteSpace(url) ? null : url;
        }
        catch
        {
            return null;
        }
    }

    public void Save(TraySettings settings)
    {
        var directory = Path.GetDirectoryName(_path);
        if (!string.IsNullOrEmpty(directory))
            Directory.CreateDirectory(directory);

        var json = JsonSerializer.Serialize(settings, JsonOptions);
        File.WriteAllText(_path, json);
    }
}

public sealed class TraySettings
{
    public string ServerUrl { get; set; } = "http://localhost:8000";
    public bool DebugModeEnabled { get; set; }
}
