namespace SproutShield.ChildWindows.Core.Worker;

/// <summary>
/// Options controlling the background agent worker loop.
/// </summary>
public sealed class AgentWorkerOptions
{
    /// <summary>
    /// Name shown in the backend for this device.
    /// </summary>
    public string DeviceName { get; set; } = Environment.MachineName;

    /// <summary>
    /// If true, enforcement (process killing, hosts file edits) runs.
    /// </summary>
    public bool EnforcementEnabled { get; set; } = true;
}
