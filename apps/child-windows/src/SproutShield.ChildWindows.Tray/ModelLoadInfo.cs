using SproutShield.ChildWindows.Core.ML;

namespace SproutShield.ChildWindows.Tray;

/// <summary>
/// Result of attempting to load the Lighthouse Keeper model in the tray app.
/// </summary>
public sealed class ModelLoadInfo
{
    public bool Loaded { get; set; }
    public string ModelPath { get; set; } = string.Empty;
    public string? ErrorMessage { get; set; }
    public bool FilesExist { get; set; }
    public string ActiveAnalyzers { get; set; } = string.Empty;
    public ITextRiskAnalyzer? Analyzer { get; set; }
}
