namespace SproutShield.ChildWindows.Core.Enforcement;

/// <summary>
/// Result of an enforcement pass.
/// </summary>
public sealed class EnforcementResult
{
    public int RulesEvaluated { get; set; }
    public int ActionsTaken { get; set; }
    public List<string> Messages { get; set; } = new();
}
