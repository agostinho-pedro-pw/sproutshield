using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Location;

/// <summary>
/// Provides the current device location.
/// </summary>
public interface ILocationProvider
{
    bool IsAvailable { get; }
    Task<LocationUpdate> GetLocationAsync(CancellationToken cancellationToken = default);
}
