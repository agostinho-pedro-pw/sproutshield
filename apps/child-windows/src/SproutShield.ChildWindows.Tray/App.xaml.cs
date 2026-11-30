using System.Windows;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Configuration;
using SproutShield.ChildWindows.Core.Reporting;
using SproutShield.ChildWindows.Core.Security;
using SproutShield.ChildWindows.Tray.ViewModels;

namespace SproutShield.ChildWindows.Tray;

public partial class App : Application
{
    public static IServiceProvider Services { get; private set; } = default!;

    protected override void OnStartup(StartupEventArgs e)
    {
        var services = new ServiceCollection();

        var settings = new AgentSettings
        {
            BaseUrl = "http://localhost:8000",
            UseMockBackend = false,
        };

        services.AddSingleton(Options.Create(settings));
        services.AddSingleton<ICredentialStore>(sp =>
        {
            var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var path = Path.Combine(localAppData, "SproutShield", "child-windows", "credentials.bin");
            return new DpapiCredentialStore(path);
        });

        services.AddHttpClient();
        services.AddSingleton<ISproutShieldApiClient>(sp =>
        {
            if (settings.UseMockBackend)
            {
                var logger = sp.GetRequiredService<ILogger<MockSproutShieldApiClient>>();
                return new MockSproutShieldApiClient(logger);
            }

            var factory = sp.GetRequiredService<IHttpClientFactory>();
            var client = factory.CreateClient();
            var logger = sp.GetRequiredService<ILogger<SproutShieldApiClient>>();
            return new SproutShieldApiClient(client, Options.Create(settings), logger);
        });

        services.AddSingleton<IAlertReporter, AlertReporter>();
        services.AddSingleton<PairingViewModel>();
        services.AddSingleton<MainWindow>();

        // Provide a no-op logger factory so types that require ILogger<T> can be resolved.
        services.AddSingleton<ILoggerFactory>(new NullLoggerFactory());
        services.AddSingleton(typeof(ILogger<>), typeof(NullLogger<>));

        Services = services.BuildServiceProvider();

        var mainWindow = Services.GetRequiredService<MainWindow>();
        mainWindow.Show();

        base.OnStartup(e);
    }
}
