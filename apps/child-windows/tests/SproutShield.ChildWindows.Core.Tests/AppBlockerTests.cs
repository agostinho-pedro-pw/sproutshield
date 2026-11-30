using Microsoft.Extensions.Logging.Abstractions;
using SproutShield.ChildWindows.Core.Enforcement;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Tests;

public class AppBlockerTests
{
    [Fact]
    public void Enforce_Throws_On_NonWindows()
    {
        if (OperatingSystem.IsWindows())
            return;

        var blocker = new ProcessAppBlocker(NullLogger<ProcessAppBlocker>.Instance);
        Assert.Throws<PlatformNotSupportedException>(() => blocker.Enforce(new List<AppRule>()));
    }

    [Fact]
    public void IsAvailable_Matches_Platform()
    {
        var blocker = new ProcessAppBlocker(NullLogger<ProcessAppBlocker>.Instance);
        Assert.Equal(OperatingSystem.IsWindows(), blocker.IsAvailable);
    }
}
