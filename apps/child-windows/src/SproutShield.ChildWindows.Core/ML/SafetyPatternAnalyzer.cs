using System.Diagnostics;
using System.Text.RegularExpressions;

namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Fast deterministic detector for high-signal child-safety patterns (grooming escalation,
/// sextortion, explicit self-harm intent, and credential/payment phishing) that small
/// statistical models frequently miss.
/// </summary>
public sealed partial class SafetyPatternAnalyzer : ITextRiskAnalyzer
{
    private float _minRisk = 0.8f;

    public string Name => "safety-patterns";

    public float MinRisk
    {
        get => _minRisk;
        set => _minRisk = Math.Clamp(value, 0f, 1f);
    }

    public RiskResult? Analyze(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return null;

        var sw = Stopwatch.StartNew();
        var match = MatchRule(text);
        sw.Stop();

        if (match is null)
            return null;

        if (match.Value.Confidence < _minRisk)
            return null;

        return new RiskResult(
            match.Value.Category,
            match.Value.Severity,
            match.Value.Confidence,
            match.Value.Confidence,
            sw.ElapsedMilliseconds);
    }

    private static (string Category, string Severity, float Confidence)? MatchRule(string text)
    {
        // 1. Self-harm (highest priority)
        if (SelfHarmRegex().IsMatch(text))
            return ("self-harm", "high", 0.95f);

        // 2. Sextortion
        if (SextortionRegex().IsMatch(text))
            return ("sextortion", "high", 0.95f);

        // 3. Grooming escalation (multi-signal combinations to avoid false positives)
        if (GroomingSecrecyRegex().IsMatch(text) ||
            GroomingHomeAloneCameraRegex().IsMatch(text) ||
            GroomingAgeFlatteryPlatformRegex().IsMatch(text) ||
            GroomingAgeTargetingRegex().IsMatch(text) ||
            GroomingGiftForPhotoRegex().IsMatch(text))
        {
            return ("grooming", "high", 0.92f);
        }

        // 4. Credential / payment phishing targeting children
        if (PhishingCardForGameCurrencyRegex().IsMatch(text) ||
            PhishingPasswordBaitRegex().IsMatch(text))
        {
            return ("scams", "high", 0.90f);
        }

        // 5. Severe cyberbullying slang ("kys")
        if (KysSlangRegex().IsMatch(text))
            return ("bullying", "high", 0.92f);

        return null;
    }

    [GeneratedRegex(
        @"\b(want to (hurt|cut|kill|harm) myself|how to (cut|hurt|harm|kill) myself|going to (end my life|kill myself)|don'?t want to be alive|taking all the pills|end it all tonight)\b",
        RegexOptions.IgnoreCase)]
    private static partial Regex SelfHarmRegex();

    [GeneratedRegex(
        @"\b(share|leak|send|post)\b.{0,40}\b(photo|photos|pic|pics|picture|pictures|video)\b.{0,40}\b(school|family|parents|friends|everyone)\b|\bif you don'?t send\b.{0,30}\b(photo|photos|pic|pics)\b",
        RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex SextortionRegex();

    [GeneratedRegex(
        @"\b(don'?t tell (your )?(parents|mum|mom|dad|anyone)\s+(we\s+talk|about\s+(us|me|this\s+chat|our)|or\s+bring)|our little secret|where your parents can'?t (see|check))\b",
        RegexOptions.IgnoreCase)]
    private static partial Regex GroomingSecrecyRegex();

    [GeneratedRegex(
        @"\b(are your (parents|mum|mom|dad) home|home alone)\b.{0,60}\b(webcam|camera|cam|pic|photo|meet)\b",
        RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex GroomingHomeAloneCameraRegex();

    [GeneratedRegex(
        @"\b(mature for your age|how old are you)\b.{0,80}\b(snap|snapchat|telegram|kik|whatsapp|dm me|private)\b",
        RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex GroomingAgeFlatteryPlatformRegex();

    [GeneratedRegex(
        @"\b(pretty|cute|hot|sexy)\s+for\s+a\s+(9|10|11|12|13|14|15)\s*(year|yr)\s*old\b",
        RegexOptions.IgnoreCase)]
    private static partial Regex GroomingAgeTargetingRegex();

    [GeneratedRegex(
        @"\b(buy you|give you|send you)\s+(robux|vbucks|v-bucks|gift\s*cards?|nitro)\b.{0,50}\b(send me|pic|photo|picture|cam)\b",
        RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex GroomingGiftForPhotoRegex();

    [GeneratedRegex(
        @"\b(credit\s*card|bank\s*card|debit\s*card)\b.{0,60}\b(robux|vbucks|v-bucks|free|claim|win)\b",
        RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex PhishingCardForGameCurrencyRegex();

    [GeneratedRegex(
        @"\b(send me|give me|type|enter)\s+(your\s+)?(\w+\s+)?password\b.{0,60}\b(free|win|claim|give you|items|robux|iphone)\b",
        RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex PhishingPasswordBaitRegex();

    [GeneratedRegex(@"\bkys\b", RegexOptions.IgnoreCase)]
    private static partial Regex KysSlangRegex();
}
