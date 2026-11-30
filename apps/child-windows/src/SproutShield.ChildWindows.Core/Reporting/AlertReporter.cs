using Microsoft.Extensions.Logging;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Models;
using SproutShield.ChildWindows.Core.Security;

namespace SproutShield.ChildWindows.Core.Reporting;

/// <summary>
/// Helper that posts alerts to /devices/{device_id}/alerts using the stored device token.
/// </summary>
public sealed class AlertReporter : IAlertReporter
{
    private readonly ISproutShieldApiClient _apiClient;
    private readonly ICredentialStore _credentialStore;
    private readonly ILogger<AlertReporter> _logger;

    public AlertReporter(ISproutShieldApiClient apiClient, ICredentialStore credentialStore, ILogger<AlertReporter> logger)
    {
        _apiClient = apiClient ?? throw new ArgumentNullException(nameof(apiClient));
        _credentialStore = credentialStore ?? throw new ArgumentNullException(nameof(credentialStore));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task<AlertResponse?> ReportAsync(AlertPayload alert, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(alert);

        var credentials = await _credentialStore.LoadAsync(cancellationToken);
        if (credentials is null)
        {
            _logger.LogWarning("Cannot report alert: device is not paired.");
            return null;
        }

        _apiClient.SetAccessToken(credentials.AccessToken);
        var response = await _apiClient.PostAlertAsync(credentials.DeviceId, alert, cancellationToken);

        if (response is { Received: true })
            _logger.LogInformation("Alert reported: {Category} ({Summary})", alert.Category, alert.Summary);
        else
            _logger.LogWarning("Alert report was not accepted by the backend.");

        return response;
    }
}
