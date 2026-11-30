namespace SproutShield.ChildWindows.Core.Configuration;

/// <summary>
/// Runtime configuration for the child agent.
/// </summary>
public sealed class AgentSettings
{
    /// <summary>
    /// Base URL of the SproutShield backend API.
    /// </summary>
    public string BaseUrl { get; set; } = "http://localhost:8000";

    /// <summary>
    /// API version segment used in URLs, e.g. "api/v1".
    /// </summary>
    public string ApiVersion { get; set; } = "api/v1";

    /// <summary>
    /// Interval between policy synchronisation attempts.
    /// </summary>
    public TimeSpan PolicySyncInterval { get; set; } = TimeSpan.FromMinutes(1);

    /// <summary>
    /// Interval between location updates.
    /// </summary>
    public TimeSpan LocationUpdateInterval { get; set; } = TimeSpan.FromMinutes(5);

    /// <summary>
    /// Interval between check-ins.
    /// </summary>
    public TimeSpan CheckInInterval { get; set; } = TimeSpan.FromMinutes(1);

    /// <summary>
    /// When true, the agent uses a mock backend client and never contacts a real server.
    /// </summary>
    public bool UseMockBackend { get; set; } = false;

    /// <summary>
    /// Namespace/prefix used when storing credentials in Windows Credential Manager.
    /// </summary>
    public string CredentialTargetPrefix { get; set; } = "SproutShield.ChildWindows";
}
