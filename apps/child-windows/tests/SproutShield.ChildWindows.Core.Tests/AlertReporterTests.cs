using Microsoft.Extensions.Logging.Abstractions;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Models;
using SproutShield.ChildWindows.Core.Reporting;
using SproutShield.ChildWindows.Core.Security;

namespace SproutShield.ChildWindows.Core.Tests;

public class AlertReporterTests
{
    [Fact]
    public async Task ReportAsync_Returns_Null_When_Not_Paired()
    {
        var store = new InMemoryCredentialStore();
        var api = new MockSproutShieldApiClient(NullLogger<MockSproutShieldApiClient>.Instance);
        var reporter = new AlertReporter(api, store, NullLogger<AlertReporter>.Instance);

        var result = await reporter.ReportAsync(new AlertPayload
        {
            Category = "test",
            Summary = "test",
        });

        Assert.Null(result);
    }

    [Fact]
    public async Task ReportAsync_Sets_Token_And_Posts_Alert()
    {
        var store = new InMemoryCredentialStore();
        await store.SaveAsync(new CredentialSet
        {
            DeviceId = "dev-1",
            AccessToken = "token-1",
            FamilyId = "fam-1",
        });

        var api = new MockSproutShieldApiClient(NullLogger<MockSproutShieldApiClient>.Instance);
        var reporter = new AlertReporter(api, store, NullLogger<AlertReporter>.Instance);

        var result = await reporter.ReportAsync(new AlertPayload
        {
            Category = "bullying",
            Severity = "high",
            Summary = "Concerning message",
        });

        Assert.NotNull(result);
        Assert.True(result!.Received);
        Assert.Equal("1", result.Id);
    }
}
