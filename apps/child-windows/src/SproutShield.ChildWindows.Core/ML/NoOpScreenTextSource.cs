namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Fallback screen text source for platforms without UI Automation support.
/// </summary>
public sealed class NoOpScreenTextSource : IScreenTextSource
{
    public Task<TextSnapshot?> CaptureAsync(CancellationToken cancellationToken = default)
        => Task.FromResult<TextSnapshot?>(null);
}
