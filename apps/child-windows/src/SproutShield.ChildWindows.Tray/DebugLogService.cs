using System;
using System.Collections.ObjectModel;
using System.IO;
using System.Text.Json;

namespace SproutShield.ChildWindows.Tray;

/// <summary>
/// Captures and persists debug information from the tray agent so parents can see
/// exactly what text is being analysed and why an alert was raised.
/// </summary>
public sealed class DebugLogService
{
    private readonly TraySettingsStore _settingsStore;
    private readonly string _logFilePath;
    private readonly ObservableCollection<DebugLogEntry> _entries = new();
    private readonly object _lock = new();

    public DebugLogService(TraySettingsStore settingsStore)
    {
        _settingsStore = settingsStore;
        Entries = new ReadOnlyObservableCollection<DebugLogEntry>(_entries);

        var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        var directory = Path.Combine(localAppData, "SproutShield", "child-windows");
        Directory.CreateDirectory(directory);
        _logFilePath = Path.Combine(directory, "debug.log");
    }

    public bool IsEnabled => _settingsStore.Load().DebugModeEnabled;

    public void SetEnabled(bool enabled)
    {
        var settings = _settingsStore.Load();
        settings.DebugModeEnabled = enabled;
        _settingsStore.Save(settings);
    }

    public ReadOnlyObservableCollection<DebugLogEntry> Entries { get; }

    public event Action<DebugLogEntry>? EntryAdded;

    public void Log(
        string source,
        string text,
        string? category,
        string? severity,
        float? confidence,
        long? inferenceMs,
        bool alertSent,
        string? details = null)
    {
        if (!IsEnabled)
            return;

        const int previewLimit = 300;
        var preview = text.Length <= previewLimit ? text : text[..previewLimit] + "…";
        preview = preview.Replace('\r', ' ').Replace('\n', ' ').Trim();

        var entry = new DebugLogEntry
        {
            Timestamp = DateTime.Now,
            Source = source,
            TextPreview = preview,
            TextLength = text.Length,
            Category = category,
            Severity = severity,
            Confidence = confidence,
            InferenceMs = inferenceMs,
            AlertSent = alertSent,
            Details = details,
        };

        lock (_lock)
        {
            _entries.Insert(0, entry);
            while (_entries.Count > 200)
                _entries.RemoveAt(_entries.Count - 1);
        }

        AppendToFile(entry);
        EntryAdded?.Invoke(entry);
    }

    public void Clear()
    {
        lock (_lock)
        {
            _entries.Clear();
        }

        try
        {
            if (File.Exists(_logFilePath))
                File.Delete(_logFilePath);
        }
        catch
        {
            // ignore
        }
    }

    private void AppendToFile(DebugLogEntry entry)
    {
        try
        {
            var line = JsonSerializer.Serialize(entry);
            File.AppendAllText(_logFilePath, line + Environment.NewLine);
        }
        catch
        {
            // ignore
        }
    }
}
