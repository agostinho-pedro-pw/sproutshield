using System.ComponentModel;
using System.Runtime.CompilerServices;
using System.Windows.Input;
using SproutShield.ChildWindows.Core.Api;
using SproutShield.ChildWindows.Core.Reporting;
using SproutShield.ChildWindows.Core.Security;

namespace SproutShield.ChildWindows.Tray.ViewModels;

/// <summary>
/// View model for the pairing / settings UI.
/// </summary>
public sealed class PairingViewModel : INotifyPropertyChanged
{
    private readonly ISproutShieldApiClient _apiClient;
    private readonly ICredentialStore _credentialStore;
    private readonly IAlertReporter _alertReporter;

    private string _pairingCode = string.Empty;
    private string _deviceName = Environment.MachineName;
    private string _statusMessage = string.Empty;
    private bool _isBusy;

    public PairingViewModel(
        ISproutShieldApiClient apiClient,
        ICredentialStore credentialStore,
        IAlertReporter alertReporter)
    {
        _apiClient = apiClient ?? throw new ArgumentNullException(nameof(apiClient));
        _credentialStore = credentialStore ?? throw new ArgumentNullException(nameof(credentialStore));
        _alertReporter = alertReporter ?? throw new ArgumentNullException(nameof(alertReporter));

        PairCommand = new RelayCommand(async _ => await PairAsync(), _ => !IsBusy);
        UnpairCommand = new RelayCommand(async _ => await UnpairAsync(), _ => !IsBusy);
        TestAlertCommand = new RelayCommand(async _ => await SendTestAlertAsync(), _ => !IsBusy);
        LoadCredentialsAsync().ConfigureAwait(false);
    }

    public string PairingCode
    {
        get => _pairingCode;
        set => SetProperty(ref _pairingCode, value);
    }

    public string DeviceName
    {
        get => _deviceName;
        set => SetProperty(ref _deviceName, value);
    }

    public string StatusMessage
    {
        get => _statusMessage;
        set => SetProperty(ref _statusMessage, value);
    }

    public bool IsBusy
    {
        get => _isBusy;
        set
        {
            if (SetProperty(ref _isBusy, value))
            {
                ((RelayCommand)PairCommand).RaiseCanExecuteChanged();
                ((RelayCommand)UnpairCommand).RaiseCanExecuteChanged();
                ((RelayCommand)TestAlertCommand).RaiseCanExecuteChanged();
            }
        }
    }

    public ICommand PairCommand { get; }
    public ICommand UnpairCommand { get; }
    public ICommand TestAlertCommand { get; }

    public async Task LoadCredentialsAsync()
    {
        var credentials = await _credentialStore.LoadAsync();
        if (credentials is not null)
        {
            _apiClient.SetAccessToken(credentials.AccessToken);
            StatusMessage = $"Paired as {credentials.DeviceId}";
        }
        else
        {
            StatusMessage = "Not paired. Enter a pairing code from the parent app.";
        }
    }

    private async Task PairAsync()
    {
        if (string.IsNullOrWhiteSpace(PairingCode))
        {
            StatusMessage = "Pairing code is required.";
            return;
        }

        IsBusy = true;
        try
        {
            var result = await _apiClient.PairAsync(PairingCode, DeviceName);
            await _credentialStore.SaveAsync(new CredentialSet
            {
                DeviceId = result.DeviceId,
                AccessToken = result.AccessToken,
                FamilyId = result.FamilyId,
            });

            _apiClient.SetAccessToken(result.AccessToken);
            StatusMessage = $"Paired successfully. Device ID: {result.DeviceId}";
        }
        catch (Exception ex)
        {
            StatusMessage = $"Pairing failed: {ex.Message}";
        }
        finally
        {
            IsBusy = false;
        }
    }

    private async Task UnpairAsync()
    {
        IsBusy = true;
        try
        {
            await _credentialStore.ClearAsync();
            StatusMessage = "Unpaired. Local credentials removed.";
        }
        catch (Exception ex)
        {
            StatusMessage = $"Unpair failed: {ex.Message}";
        }
        finally
        {
            IsBusy = false;
        }
    }

    private async Task SendTestAlertAsync()
    {
        var response = await _alertReporter.ReportAsync(new()
        {
            Category = "test",
            Severity = "low",
            Summary = "Test alert from SproutShield child agent.",
        });

        StatusMessage = response is { Received: true }
            ? "Test alert sent successfully."
            : "Failed to send test alert.";
    }

    public event PropertyChangedEventHandler? PropertyChanged;

    private bool SetProperty<T>(ref T field, T value, [CallerMemberName] string propertyName = "")
    {
        if (EqualityComparer<T>.Default.Equals(field, value))
            return false;

        field = value;
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        return true;
    }
}

public sealed class RelayCommand : ICommand
{
    private readonly Func<object?, Task> _executeAsync;
    private readonly Predicate<object?>? _canExecute;

    public RelayCommand(Func<object?, Task> executeAsync, Predicate<object?>? canExecute = null)
    {
        _executeAsync = executeAsync ?? throw new ArgumentNullException(nameof(executeAsync));
        _canExecute = canExecute;
    }

    public bool CanExecute(object? parameter) => _canExecute?.Invoke(parameter) ?? true;

    public async void Execute(object? parameter) => await _executeAsync(parameter);

    public event EventHandler? CanExecuteChanged;

    public void RaiseCanExecuteChanged() => CanExecuteChanged?.Invoke(this, EventArgs.Empty);
}
