using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Enforcement;

/// <summary>
/// Enforces application rules by blocking/allowing processes.
/// </summary>
public interface IAppBlocker
{
    bool IsAvailable { get; }
    EnforcementResult Enforce(IReadOnlyList<AppRule> rules);
}
