namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Configuration for the Lighthouse Keeper on-device child-safety classifier.
///
/// Lighthouse Keeper is an open-source model by Prosperity Technologies, licensed
/// under Apache 2.0: https://huggingface.co/Prosperitytech/lighthouse-keeper
/// </summary>
public static class LighthouseConfig
{
    public const string Name = "lighthouse-keeper";
    public const string BundledVersion = "0.3";
    public const float DefaultMinRisk = 0.8f;
    public const int MaxTokens = 256;
    public const long BosId = 2L;

    public static IReadOnlyList<string> Categories { get; } = new[]
    {
        "bullying",
        "eating-disorders",
        "gambling",
        "graphic-content",
        "grooming",
        "hate-speech",
        "privacy-threats",
        "scams",
        "self-harm",
        "sextortion",
        "sexual-content",
        "substance-use",
        "violence"
    };

    public static IReadOnlyList<string> Levels { get; } = new[] { "none", "low", "review", "high" };

    public static IReadOnlyList<string> TieBreakOrder { get; } = new[]
    {
        "self-harm",
        "sextortion",
        "grooming",
        "sexual-content",
        "violence",
        "graphic-content",
        "eating-disorders",
        "substance-use",
        "hate-speech",
        "scams",
        "privacy-threats",
        "gambling",
        "bullying"
    };
}
