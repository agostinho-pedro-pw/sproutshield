using System.Windows;
using SproutShield.ChildWindows.Tray.ViewModels;

namespace SproutShield.ChildWindows.Tray;

public partial class MainWindow : Window
{
    public MainWindow(PairingViewModel viewModel)
    {
        InitializeComponent();
        DataContext = viewModel;
    }
}
