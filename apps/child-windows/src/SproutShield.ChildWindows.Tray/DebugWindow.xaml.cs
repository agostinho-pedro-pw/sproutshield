using System.Windows;

namespace SproutShield.ChildWindows.Tray;

public partial class DebugWindow : Window
{
    private readonly DebugLogService _debugLog;

    public DebugWindow(DebugLogService debugLog)
    {
        _debugLog = debugLog;
        InitializeComponent();
        LogDataGrid.ItemsSource = _debugLog.Entries;
        _debugLog.EntryAdded += _ => Dispatcher.Invoke(() =>
        {
            if (_debugLog.Entries.Count > 0)
                LogDataGrid.ScrollIntoView(_debugLog.Entries[0]);
        });
        Closing += (_, e) =>
        {
            e.Cancel = true;
            Hide();
        };
    }

    private void ClearButton_Click(object sender, RoutedEventArgs e)
    {
        _debugLog.Clear();
    }
}
