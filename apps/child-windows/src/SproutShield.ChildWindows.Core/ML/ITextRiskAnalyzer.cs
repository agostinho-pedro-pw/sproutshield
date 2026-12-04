namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Common contract for on-device text risk analyzers (ML models, pattern detectors, or ensembles).
/// </summary>
public interface ITextRiskAnalyzer
{
    string Name { get; }
    float MinRisk { get; set; }
    RiskResult? Analyze(string text);
}
