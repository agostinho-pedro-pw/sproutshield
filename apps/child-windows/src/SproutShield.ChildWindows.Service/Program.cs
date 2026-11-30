using Microsoft.Extensions.Options;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Configuration;
using SproutShield.ChildWindows.Core.Enforcement;
using SproutShield.ChildWindows.Core.Location;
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
            var logger = sp.GetRequiredService<ILogger<SproutShieldApiClient>>();
            return new SproutShieldApiClient(client, Options.Create(settings), logger);
        });

        builder.Services.AddSingleton<IAppBlocker, ProcessAppBlocker>();
        builder.Services.AddSingleton<IWebBlocker, HostsFileWebBlocker>();
        builder.Services.AddSingleton<ILocationProvider>(sp =>
        {
            var windowsLogger = sp.GetRequiredService<ILogger<WindowsLocationProvider>>();
            var windows = new WindowsLocationProvider(windowsLogger);
            if (windows.IsAvailable)
                return windows;

            var ipLogger = sp.GetRequiredService<ILogger<IpLocationProvider>>();
            return sp.GetRequiredService<IHttpClientFactory>().CreateClient(nameof(IpLocationProvider)) is { } httpClient
                ? new IpLocationProvider(httpClient, ipLogger)
                : throw new InvalidOperationException("No location provider available.");
        });

        builder.Services.AddHostedService<AgentWorker>();

        var host = builder.Build();
        host.Run();
    }
}
