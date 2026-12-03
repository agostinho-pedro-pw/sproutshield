using System.Text;
using SproutShield.ChildWindows.Core.ML;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Tests;

public class LighthouseTests
{
    [Fact]
    public void LighthouseConfig_Has_13_Categories()
    {
        Assert.Equal(13, LighthouseConfig.Categories.Count);
        Assert.Contains("grooming", LighthouseConfig.Categories);
        Assert.Contains("sextortion", LighthouseConfig.Categories);
    }

    [Fact]
    public void TextRiskAnalyzer_Create_Returns_Null_When_Model_Missing()
    {
        var analyzer = TextRiskAnalyzer.Create(Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString()));
        Assert.Null(analyzer);
    }

    [Fact]
    public void Policy_ShouldScanSource_Respects_MlSettings()
    {
        var policy = new Policy
        {
            MlSettings = new MlSettings
            {
                ScreenTextAnalysisEnabled = true,
                ScanMode = "selected",
                ScanPackages = new List<string> { "chrome" }
            }
        };

        Assert.True(policy.ShouldScanSource("chrome"));
        Assert.False(policy.ShouldScanSource("notepad"));

        policy.MlSettings.ScreenTextAnalysisEnabled = false;
        Assert.False(policy.ShouldScanSource("chrome"));
    }

    [Fact]
    public void RollingTextWindow_Combines_MultiTurn_Messages_Without_Duplicating_Overlap()
    {
        var window = new RollingTextWindow(maxEntriesPerSource: 10);

        var first = window.Append("discord", "UserA: hey\nUserB: nobody asked you");
        Assert.True(first.HasNewContent);
        Assert.Equal("UserA: hey\nUserB: nobody asked you", first.WindowText);

        var repeated = window.Append("discord", "UserA: hey\nUserB: nobody asked you");
        Assert.False(repeated.HasNewContent);

        var second = window.Append("discord", "UserB: nobody asked you\nUserB: why are you even here");
        Assert.True(second.HasNewContent);
        Assert.Equal("UserA: hey\nUserB: nobody asked you\nUserB: why are you even here", second.WindowText);
    }

    [Fact]
    public void RollingTextWindow_Trims_Oldest_Entries_To_MaxLength()
    {
        var window = new RollingTextWindow(maxEntriesPerSource: 10);

        window.Append("chrome", "first message", maxLength: 30);
        var result = window.Append("chrome", "second message\nthird message", maxLength: 30);

        Assert.True(result.HasNewContent);
        Assert.True(result.WindowText.Length <= 30);
        Assert.DoesNotContain("first message", result.WindowText);
        Assert.Contains("third message", result.WindowText);
    }

    [Fact]
    public void RollingTextWindow_Expires_Stale_Entries_And_Isolates_Sources()
    {
        var now = new DateTimeOffset(2026, 12, 3, 21, 0, 0, TimeSpan.Zero);
        var window = new RollingTextWindow(maxEntriesPerSource: 10, maxAge: TimeSpan.FromMinutes(2), clock: () => now);

        window.Append("discord", "old chat line");
        window.Append("notepad", "scratch note");

        now = now.AddMinutes(3);
        var result = window.Append("discord", "fresh chat line");

        Assert.True(result.HasNewContent);
        Assert.Equal("fresh chat line", result.WindowText);
    }

    [Fact]
    public void UiAutomationTextSource_AppendLines_Deduplicates_And_Respects_MaxLength()
    {
        var sb = new StringBuilder();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        UiAutomationTextSource.AppendLines("Hello world\nHello world\nSecond line", sb, seen, maxLength: 20);

        Assert.Equal("Hello world\nSecond l", sb.ToString());
    }

    [Fact]
    public void UiAutomationTextSource_ShouldScanBackgroundProcess_Matches_Chat_Browsers_And_Policy()
    {
        Assert.True(UiAutomationTextSource.ShouldScanBackgroundProcess("discord"));
        Assert.True(UiAutomationTextSource.ShouldScanBackgroundProcess("chrome"));
        Assert.False(UiAutomationTextSource.ShouldScanBackgroundProcess("notepad"));
        Assert.False(UiAutomationTextSource.ShouldScanBackgroundProcess("SproutShield.ChildWindows.Tray"));
        Assert.True(UiAutomationTextSource.ShouldScanBackgroundProcess("customchat", new[] { "customchat" }));
    }
}
