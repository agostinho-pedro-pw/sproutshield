using SproutShield.ChildWindows.Core.Models;
using SproutShield.ChildWindows.Core.Reporting;

namespace SproutShield.ChildWindows.Core.Tests;

public sealed class InMemoryOfflineAlertStore : IOfflineAlertStore
{
    private readonly List<QueuedAlert> _alerts = new();

    public Task EnqueueAsync(AlertPayload alert, CancellationToken cancellationToken = default)
    {
        lock (_alerts)
        {
            _alerts.Add(new QueuedAlert { Payload = alert });
        }
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<QueuedAlert>> DequeueAsync(CancellationToken cancellationToken = default)
    {
        lock (_alerts)
        {
            return Task.FromResult<IReadOnlyList<QueuedAlert>>(_alerts.ToList());
        }
    }

    public Task RemoveAsync(QueuedAlert alert, CancellationToken cancellationToken = default)
    {
        lock (_alerts)
        {
            _alerts.RemoveAll(a => a.Id == alert.Id);
        }
        return Task.CompletedTask;
    }

    public Task PruneAsync(TimeSpan maxAge, CancellationToken cancellationToken = default)
    {
        lock (_alerts)
        {
            var cutoff = DateTimeOffset.UtcNow.Subtract(maxAge);
            _alerts.RemoveAll(a => a.CreatedAt < cutoff);
        }
        return Task.CompletedTask;
    }
}
