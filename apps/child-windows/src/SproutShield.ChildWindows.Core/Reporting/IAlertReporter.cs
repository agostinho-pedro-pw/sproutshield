using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Reporting;

/// <summary>
/// Sends alert events to the backend.
/// </summary>
public interface IAlertReporter
{
    Task<AlertResponse?> ReportAsync(AlertPayload alert, CancellationToken cancellationToken = default);
    Task FlushAsync(CancellationToken cancellationToken = default);
}
