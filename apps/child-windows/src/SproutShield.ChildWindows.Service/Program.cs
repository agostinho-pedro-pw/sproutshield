using Microsoft.Extensions.Options;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Configuration;
using SproutShield.ChildWindows.Core.Enforcement;
using SproutShield.ChildWindows.Core.Location;
using SproutShield.ChildWindows.Core.ML;
using SproutShield.ChildWindows.Core.Reporting;
using SproutShield.ChildWindows.Core.Security;
using SproutShield.ChildWindows.Core.Worker;

namespace SproutShield.ChildWindows.Service;

public static class Program
{
    public static void Main(string[] args)
    {
        var builder = Host.CreateApplicationBuilder(args);

        builder.Services.Configure<AgentSettings>(builder.Configuration.GetSection("SproutShield"));
        builder.Services.Configure<AgentWorkerOptions>(builder.Configuration.GetSection("SproutShield:Worker"));

        builder.Services.AddSingleton<ICredentialStore>(sp =>
        {
            var settings = sp.GetRequiredService<IOptions<AgentSettings>>().Value;
            var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var path = Path.Combine(localAppData, "SproutShield", "child-windows", "credentials.bin");
            var logger = sp.GetService<ILogger<DpapiCredentialStore>>();
            return new DpapiCredentialStore(path, logger);
        });

        builder.Services.AddHttpClient<ILocationProvider, IpLocationProvider>();

        builder.Services.AddSingleton<ISproutShieldApiClient>(sp =>
        {
            var settings = sp.GetRequiredService<IOptions<AgentSettings>>().Value;
            if (settings.UseMockBackend)
            {
                var logger = sp.GetRequiredService<ILogger<MockSproutShieldApiClient>>();
                return new MockSproutShieldApiClient(logger);
            }

            var httpClientFactory = sp.GetRequiredService<IHttpClientFactory>();
            var client = httpClientFactory.CreateClient();
            var apiLogger = sp.GetRequiredService<ILogger<SproutShieldApiClient>>();
            return new SproutShieldApiClient(client, Options.Create(settings), apiLogger);
        });

        builder.Services.AddSingleton<IAppBlocker, ProcessAppBlocker>();
        builder.Services.AddSingleton<IWebBlocker, HostsFileWebBlocker>();
        builder.Services.AddSingleton<IOfflineAlertStore>(sp =>
        {
            var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var dbPath = Path.Combine(localAppData, "SproutShield", "child-windows", "alerts.db");
            var logger = sp.GetService<ILogger<SqliteOfflineAlertStore>>();
            return new SqliteOfflineAlertStore(dbPath, logger);
        });
        builder.Services.AddSingleton<IAlertReporter, AlertReporter>();
        builder.Services.AddSingleton<TextRiskAnalyzer?>(sp =>
        {
            var logger = sp.GetService<ILogger<TextRiskAnalyzer>>();
            var modelPath = Path.Combine(AppContext.BaseDirectory, "keeper");
            return TextRiskAnalyzer.Create(modelPath, logger);
        });
        builder.Services.AddSingleton<IScreenTextSource, UiAutomationTextSource>();
        builder.Services.AddSingleton<ScreenTextAnalyzer>(sp =>
        {
            var analyzer = sp.GetService<TextRiskAnalyzer?>();
            var textSource = sp.GetRequiredService<IScreenTextSource>();
            var reporter = sp.GetRequiredService<IAlertReporter>();
            var logger = sp.GetService<ILogger<ScreenTextAnalyzer>>();
            return new ScreenTextAnalyzer(analyzer, textSource, reporter, logger);
        });
        builder.Services.AddSingleton<ILocationProvider>(sp =>
        {
            var windowsLogger = sp.GetRequiredService<ILogger<WindowsLocationProvider>>();
            var windows = new WindowsLocationProvider(windowsLogger);
            if (windows.IsAvailable)
                return windows;

            var ipLogger = sp.GetRequiredService<ILogger<IpLocationProvider>>();
            return sp.GetRequiredService<IHttpClientFactory>().CreateClient() is { } httpClient
                ? new IpLocationProvider(httpClient, ipLogger)
                : throw new InvalidOperationException("No location provider available.");
        });

        builder.Services.AddHostedService<AgentWorker>();

        var host = builder.Build();
        host.Run();
    }
}
