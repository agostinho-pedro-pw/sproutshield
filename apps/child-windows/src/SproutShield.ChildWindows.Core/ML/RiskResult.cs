namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Result of an on-device text risk analysis.
/// </summary>
/// <param name="Category">The highest-risk Lighthouse Keeper category, e.g. "grooming".</param>
/// <param name="Severity">One of "low", "review", or "high".</param>
/// <param name="Confidence">Model probability for the reported severity level.</param>
/// <param name="Risk">1 - probability of "none" for the reported category.</param>
/// <param name="Ms">Inference time in milliseconds.</param>
public sealed record RiskResult(
    string Category,
    string Severity,
    float Confidence,
    float Risk,
    long Ms);
