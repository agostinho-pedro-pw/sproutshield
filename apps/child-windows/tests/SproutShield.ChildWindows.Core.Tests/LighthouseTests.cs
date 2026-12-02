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
}
