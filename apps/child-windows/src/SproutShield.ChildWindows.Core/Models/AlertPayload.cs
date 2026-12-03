using System.Text.Json.Serialization;

namespace SproutShield.ChildWindows.Core.Models;

/// <summary>
/// Payload for POST /api/v1/devices/{id}/alerts.
/// </summary>
public sealed class AlertPayload
{
    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;

    [JsonPropertyName("severity")]
    public string Severity { get; set; } = "medium";

    [JsonPropertyName("summary")]
    public string Summary { get; set; } = string.Empty;

    [JsonPropertyName("details")]
    public string? Details { get; set; }

    [JsonPropertyName("confidence")]
    public float? Confidence { get; set; }
}
