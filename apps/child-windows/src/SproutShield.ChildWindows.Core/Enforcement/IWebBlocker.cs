using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Enforcement;

/// <summary>
/// Enforces web rules by blocking/allowing hosts.
/// </summary>
public interface IWebBlocker
{
    bool IsAvailable { get; }
    EnforcementResult ApplyRules(IReadOnlyList<WebRule> rules);
}
