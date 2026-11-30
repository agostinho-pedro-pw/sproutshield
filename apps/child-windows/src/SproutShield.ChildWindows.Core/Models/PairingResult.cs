using System.Text.Json.Serialization;

namespace SproutShield.ChildWindows.Core.Models;

/// <summary>
/// Response from POST /api/v1/devices/pair.
/// </summary>
public sealed class PairingResult
{
    [JsonPropertyName("device_id")]
    public string DeviceId { get; set; } = string.Empty;

    [JsonPropertyName("access_token")]
    public string AccessToken { get; set; } = string.Empty;

    [JsonPropertyName("family_id")]
    public string FamilyId { get; set; } = string.Empty;
}
