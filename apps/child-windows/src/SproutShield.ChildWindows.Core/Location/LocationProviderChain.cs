using Microsoft.Extensions.Logging;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Location;

/// <summary>
/// Tries providers in order until one returns a non-zero location.
/// </summary>
public sealed class LocationProviderChain : ILocationProvider
{
    private readonly IReadOnlyList<ILocationProvider> _providers;
    private readonly ILogger<LocationProviderChain>? _logger;

    public LocationProviderChain(IEnumerable<ILocationProvider> providers, ILogger<LocationProviderChain>? logger = null)
    {
        _providers = providers.ToList();
        _logger = logger;
    }

    public bool IsAvailable => _providers.Any(p => p.IsAvailable);

    public async Task<LocationUpdate> GetLocationAsync(CancellationToken cancellationToken = default)
    {
        foreach (var provider in _providers)
        {
            if (!provider.IsAvailable)
                continue;

            try
            {
                var location = await provider.GetLocationAsync(cancellationToken);
                if (location is { Latitude: not 0.0 } or { Longitude: not 0.0 })
                {
                    _logger?.LogDebug("Location resolved by {Provider}: {Latitude},{Longitude}", provider.GetType().Name, location.Latitude, location.Longitude);
                    return location;
                }
            }
            catch (Exception ex)
            {
                _logger?.LogWarning(ex, "Location provider {Provider} failed.", provider.GetType().Name);
            }
        }

        return new LocationUpdate { Latitude = 0.0, Longitude = 0.0 };
    }
}
