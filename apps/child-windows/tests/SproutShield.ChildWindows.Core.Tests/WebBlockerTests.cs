using Microsoft.Extensions.Logging.Abstractions;
using SproutShield.ChildWindows.Core.Enforcement;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Tests;

public class WebBlockerTests
{
    [Fact]
    public void ReplaceManagedSection_Adds_Ipv4_And_Ipv6_Block_Entries()
    {
        var input = "127.0.0.1 localhost";
        var rules = new List<string> { "bad.example.com", "another.test" };
        var output = HostsFileWebBlocker.ReplaceManagedSection(input, rules);

        Assert.Contains(HostsFileWebBlocker.MarkerStart, output);
        Assert.Contains(HostsFileWebBlocker.MarkerEnd, output);
        Assert.Contains("127.0.0.1 bad.example.com", output);
        Assert.Contains("::1 bad.example.com", output);
        Assert.Contains("127.0.0.1 another.test", output);
        Assert.Contains("::1 another.test", output);
    }

    [Fact]
    public void ExpandHostVariants_Includes_Www_For_Bare_Domain()
    {
        var expanded = HostsFileWebBlocker.ExpandHostVariants("example.com").ToList();
        Assert.Contains("example.com", expanded);
        Assert.Contains("www.example.com", expanded);

        var alreadyWww = HostsFileWebBlocker.ExpandHostVariants("www.example.com").ToList();
        Assert.Single(alreadyWww);
    }

    [Fact]
    public void ReplaceManagedSection_Removes_Old_Section()
    {
        var input = $"127.0.0.1 localhost{Environment.NewLine}{HostsFileWebBlocker.MarkerStart}{Environment.NewLine}127.0.0.1 old.com{Environment.NewLine}{HostsFileWebBlocker.MarkerEnd}{Environment.NewLine}";
        var rules = new List<string> { "new.com" };
        var output = HostsFileWebBlocker.ReplaceManagedSection(input, rules);

        Assert.DoesNotContain("old.com", output);
        Assert.Contains("127.0.0.1 new.com", output);
    }

    [Fact]
    public void ReplaceManagedSection_Clears_When_No_Rules()
    {
        var input = $"127.0.0.1 localhost{Environment.NewLine}{HostsFileWebBlocker.MarkerStart}{Environment.NewLine}127.0.0.1 old.com{Environment.NewLine}{HostsFileWebBlocker.MarkerEnd}{Environment.NewLine}";
        var output = HostsFileWebBlocker.ReplaceManagedSection(input, new List<string>());

        Assert.DoesNotContain(HostsFileWebBlocker.MarkerStart, output);
        Assert.DoesNotContain("old.com", output);
    }

    [Fact]
    public void ApplyRules_Throws_On_NonWindows()
    {
        if (OperatingSystem.IsWindows())
            return;

        var blocker = new HostsFileWebBlocker("/tmp/hosts", NullLogger<HostsFileWebBlocker>.Instance);
        Assert.Throws<PlatformNotSupportedException>(() => blocker.ApplyRules(new List<WebRule>()));
    }
}
