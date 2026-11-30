using System.Text.Json.Serialization;

namespace SproutShield.ChildWindows.Core.Models;

/// <summary>
/// Payload for POST /api/v1/devices/{id}/location.
/// </summary>
public sealed class LocationUpdate
{
    [JsonPropertyName("latitude")]
    public double Latitude { get; set; }

    [JsonPropertyName("longitude")]
    public double Longitude { get; set; }
}
