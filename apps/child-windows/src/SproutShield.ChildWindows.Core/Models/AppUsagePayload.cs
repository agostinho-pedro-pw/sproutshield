using System.Text.Json.Serialization;

namespace SproutShield.ChildWindows.Core.Models;

/// <summary>
/// Request body for POST /api/v1/devices/{id}/usage.
/// </summary>
public sealed class AppUsagePayload
{
    [JsonPropertyName("entries")]
    public List<AppUsageEntry> Entries { get; set; } = new();
}
