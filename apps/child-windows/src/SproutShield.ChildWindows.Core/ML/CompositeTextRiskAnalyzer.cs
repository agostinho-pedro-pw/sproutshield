namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Ensemble analyzer that cleans captured screen text once, runs all enabled local
/// analyzers (Lighthouse Keeper, optional MiniLMv2 toxicity specialist, and deterministic
/// safety patterns), and returns the highest-severity / highest-priority risk result.
/// </summary>
public sealed class CompositeTextRiskAnalyzer : ITextRiskAnalyzer, IDisposable
{
    private readonly IReadOnlyList<ITextRiskAnalyzer> _analyzers;
    private float _minRisk = LighthouseConfig.DefaultMinRisk;

    public CompositeTextRiskAnalyzer(IEnumerable<ITextRiskAnalyzer> analyzers)
    {
        _analyzers = analyzers.Where(a => a is not null).ToList();
    }

    public string Name => $"composite({string.Join("+", _analyzers.Select(a => a.Name))})";

    public int AnalyzerCount => _analyzers.Count;

    public float MinRisk
    {
        get => _minRisk;
        set
        {
            _minRisk = Math.Clamp(value, 0f, 1f);
            foreach (var analyzer in _analyzers)
                analyzer.MinRisk = _minRisk;
        }
    }

    public RiskResult? Analyze(string text)
    {
        if (_analyzers.Count == 0 || string.IsNullOrWhiteSpace(text))
            return null;

        var cleaned = ScreenTextSanitizer.Clean(text);
        if (string.IsNullOrWhiteSpace(cleaned))
            return null;

        RiskResult? best = null;
        long totalMs = 0;

        foreach (var analyzer in _analyzers)
        {
            var result = analyzer.Analyze(cleaned);
            if (result is null)
                continue;

            totalMs += result.Ms;
            if (best is null || IsHigherPriority(result, best))
                best = result;
        }

        return best is null ? null : best with { Ms = totalMs };
    }

    private static bool IsHigherPriority(RiskResult candidate, RiskResult current)
    {
        int candLevel = SeverityRank(candidate.Severity);
        int currLevel = SeverityRank(current.Severity);
        if (candLevel != currLevel)
            return candLevel > currLevel;

        int candPriority = CategoryPriority(candidate.Category);
        int currPriority = CategoryPriority(current.Category);
        if (candPriority != currPriority)
            return candPriority < currPriority; // Lower index in TieBreakOrder = higher priority

        return candidate.Confidence > current.Confidence;
    }

    private static int SeverityRank(string severity) => severity.ToLowerInvariant() switch
    {
        "high" => 3,
        "review" => 2,
        "low" => 1,
        _ => 0,
    };

    private static int CategoryPriority(string category)
    {
        for (int i = 0; i < LighthouseConfig.TieBreakOrder.Count; i++)
        {
            if (string.Equals(LighthouseConfig.TieBreakOrder[i], category, StringComparison.OrdinalIgnoreCase))
                return i;
        }
        return LighthouseConfig.TieBreakOrder.Count;
    }

    public void Dispose()
    {
        foreach (var analyzer in _analyzers)
        {
            if (analyzer is IDisposable disposable)
                disposable.Dispose();
        }
    }
}
