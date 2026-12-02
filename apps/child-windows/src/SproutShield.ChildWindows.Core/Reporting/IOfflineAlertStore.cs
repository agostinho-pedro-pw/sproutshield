using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Reporting;

/// <summary>
/// Persisted queue for alerts that could not be sent immediately.
/// </summary>
public interface IOfflineAlertStore
{
    Task EnqueueAsync(AlertPayload alert, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<QueuedAlert>> DequeueAsync(CancellationToken cancellationToken = default);
    Task RemoveAsync(QueuedAlert alert, CancellationToken cancellationToken = default);
    Task PruneAsync(TimeSpan maxAge, CancellationToken cancellationToken = default);
}

/// <summary>
/// A persisted alert with a unique identity.
/// </summary>
public sealed class QueuedAlert
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public AlertPayload Payload { get; set; } = new();
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
