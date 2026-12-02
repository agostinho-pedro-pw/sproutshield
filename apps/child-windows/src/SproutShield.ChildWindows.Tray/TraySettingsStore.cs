using System.IO;
using System.Text.Json;

namespace SproutShield.ChildWindows.Tray;

/// <summary>
/// Persistent tray app settings stored in %LOCALAPPDATA%\SproutShield\child-windows\settings.json.
/// </summary>
public sealed class TraySettingsStore
{
    private readonly string _path;

    public TraySettingsStore(string path)
    {
        _path = path ?? throw new ArgumentNullException(nameof(path));
    }

    public static TraySettingsStore Default()
    {
        var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        var directory = Path.Combine(localAppData, "SproutShield", "child-windows");
        Directory.CreateDirectory(directory);
        return new TraySettingsStore(Path.Combine(directory, "settings.json"));
    }

    public TraySettings Load()
    {
        if (!File.Exists(_path))
            return new TraySettings();

        try
        {
            var json = File.ReadAllText(_path);
            return JsonSerializer.Deserialize(json, TraySettingsContext.Default.TraySettings) ?? new TraySettings();
        }
        catch
        {
            return new TraySettings();
        }
    }

    public void Save(TraySettings settings)
    {
        var directory = Path.GetDirectoryName(_path);
        if (!string.IsNullOrEmpty(directory))
            Directory.CreateDirectory(directory);

        var json = JsonSerializer.Serialize(settings, TraySettingsContext.Default.TraySettings);
        File.WriteAllText(_path, json);
    }
}

public sealed class TraySettings
{
    public string ServerUrl { get; set; } = "http://localhost:8000";
}

[JsonSerializable(typeof(TraySettings))]
internal partial class TraySettingsContext : JsonSerializerContext
{
}
