using System.Drawing;
using System.IO;
using System.Net.Http;
using System.Windows;
using System.Windows.Forms;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Configuration;
using SproutShield.ChildWindows.Core.ML;
using SproutShield.ChildWindows.Core.Reporting;
using SproutShield.ChildWindows.Core.Security;
using SproutShield.ChildWindows.Tray.ViewModels;
using Application = System.Windows.Application;

namespace SproutShield.ChildWindows.Tray;

public partial class App : Application
{
    private NotifyIcon? _notifyIcon;

    public static IServiceProvider Services { get; private set; } = default!;

    protected override void OnStartup(StartupEventArgs e)
    {
        var services = new ServiceCollection();

        var settingsStore = TraySettingsStore.Default();
        var traySettings = settingsStore.Load();

        var settings = new AgentSettings
        {
            BaseUrl = traySettings.ServerUrl,
            UseMockBackend = false,
        };

        services.AddSingleton(Options.Create(settings));
        services.AddSingleton(settingsStore);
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
            var apiLogger = sp.GetRequiredService<ILogger<SproutShieldApiClient>>();
            return new SproutShieldApiClient(client, Options.Create(settings), apiLogger);
        });

        services.AddSingleton<IOfflineAlertStore>(sp =>
        {
            var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var dbPath = Path.Combine(localAppData, "SproutShield", "child-windows", "alerts.db");
            return new SqliteOfflineAlertStore(dbPath);
        });
        services.AddSingleton<IAlertReporter, AlertReporter>();
        services.AddSingleton<IScreenTextSource, UiAutomationTextSource>();
        services.AddSingleton<TrayScreenTextWorker>();
        services.AddSingleton<AppUsageTracker>();
        services.AddSingleton<DebugLogService>();
        services.AddSingleton<DebugWindow>();
        services.AddSingleton(sp =>
        {
            var modelPath = Path.Combine(AppContext.BaseDirectory, "keeper");
            var info = new ModelLoadInfo
            {
                ModelPath = modelPath,
                FilesExist = File.Exists(Path.Combine(modelPath, "keeper.onnx")) && File.Exists(Path.Combine(modelPath, "keeper.spm")),
            };

            try
            {
                info.Analyzer = TextRiskAnalyzer.Create(modelPath);
                info.Loaded = info.Analyzer is not null;
                if (info.Analyzer is null)
                    info.ErrorMessage = "Model files were found but could not be initialized.";
            }
            catch (Exception ex)
            {
                info.ErrorMessage = ex.Message;
            }

            return info;
        });
        services.AddSingleton<TextRiskAnalyzer?>(sp => sp.GetRequiredService<ModelLoadInfo>().Analyzer);
        services.AddSingleton<PairingViewModel>();
        services.AddSingleton<MainWindow>();

        // Provide a no-op logger factory so types that require ILogger<T> can be resolved.
        services.AddSingleton<ILoggerFactory>(new NullLoggerFactory());
        services.AddSingleton(typeof(ILogger<>), typeof(NullLogger<>));

        Services = services.BuildServiceProvider();

        // Migrate any existing user-scoped DPAPI credentials to machine scope so the
        // Windows service (LocalSystem) can decrypt them after updates/reinstalls.
        _ = Task.Run(async () =>
        {
            try
            {
                var credentialStore = Services.GetRequiredService<ICredentialStore>();
                var credentials = await credentialStore.LoadAsync();
                if (credentials is not null)
                    await credentialStore.SaveAsync(credentials);
            }
            catch
            {
                // ignore migration errors; pairing flow will handle missing credentials
            }
        });

        var screenWorker = Services.GetRequiredService<TrayScreenTextWorker>();
        screenWorker.Start();

        var usageTracker = Services.GetRequiredService<AppUsageTracker>();
        usageTracker.Start();

        InitializeTrayIcon();

        // Do not show the main window on startup; user opens it from the tray menu.
        var mainWindow = Services.GetRequiredService<MainWindow>();
        mainWindow.Closing += (_, args) =>
        {
            args.Cancel = true;
            mainWindow.Hide();
        };

        base.OnStartup(e);
    }

    protected override void OnExit(ExitEventArgs e)
    {
        Services.GetRequiredService<AppUsageTracker>().Dispose();
        Services.GetRequiredService<TrayScreenTextWorker>().Dispose();
        _notifyIcon?.Dispose();
        base.OnExit(e);
    }

    private void InitializeTrayIcon()
    {
        _notifyIcon = new NotifyIcon
        {
            Text = "SproutShield Child Agent",
            Visible = true,
            // Fallback to the stock information icon if no custom icon is present.
            Icon = SystemIcons.Information,
        };

        var contextMenu = new ContextMenuStrip();
        var openItem = new ToolStripMenuItem("Open Settings");
        openItem.Click += (_, _) => ShowSettings();

        var debugWindowItem = new ToolStripMenuItem("Open Debug Log");
        debugWindowItem.Click += (_, _) => ShowDebugWindow();

        var debugModeItem = new ToolStripMenuItem("Debug Mode")
        {
            CheckOnClick = true,
            Checked = Services.GetRequiredService<DebugLogService>().IsEnabled,
        };
        debugModeItem.CheckedChanged += (_, _) =>
        {
            Services.GetRequiredService<DebugLogService>().SetEnabled(debugModeItem.Checked);
        };

        var exitItem = new ToolStripMenuItem("Exit");
        exitItem.Click += (_, _) => Shutdown();

        contextMenu.Items.Add(openItem);
        contextMenu.Items.Add(debugWindowItem);
        contextMenu.Items.Add(debugModeItem);
        contextMenu.Items.Add(new ToolStripSeparator());
        contextMenu.Items.Add(exitItem);

        _notifyIcon.ContextMenuStrip = contextMenu;
        _notifyIcon.DoubleClick += (_, _) => ShowSettings();
    }

    private static void ShowDebugWindow()
    {
        var existing = Application.Current.Windows.OfType<DebugWindow>().FirstOrDefault();
        if (existing is not null)
        {
            existing.Activate();
            return;
        }
        var window = Services.GetRequiredService<DebugWindow>();
        window.Show();
        window.Activate();
    }

    private static void ShowSettings()
    {
        var window = Services.GetRequiredService<MainWindow>();
        if (window.IsVisible)
        {
            window.Activate();
        }
        else
        {
            window.Show();
            window.WindowState = WindowState.Normal;
            window.Activate();
        }
    }
}
