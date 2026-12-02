namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Represents a snapshot of text captured from a window.
/// </summary>
public sealed class TextSnapshot
{
    public string Source { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public DateTimeOffset CapturedAt { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Captures on-screen text from other applications.
/// </summary>
public interface IScreenTextSource
{
    Task<TextSnapshot?> CaptureAsync(CancellationToken cancellationToken = default);
}
