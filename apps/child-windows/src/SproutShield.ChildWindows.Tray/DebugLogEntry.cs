using System;

namespace SproutShield.ChildWindows.Tray;

public sealed class DebugLogEntry
{
    public DateTime Timestamp { get; set; } = DateTime.Now;
    public string Source { get; set; } = string.Empty;
    public string TextPreview { get; set; } = string.Empty;
    public int TextLength { get; set; }
    public string? Category { get; set; }
    public string? Severity { get; set; }
    public float? Confidence { get; set; }
    public long? InferenceMs { get; set; }
    public bool AlertSent { get; set; }
    public string? Details { get; set; }
}
