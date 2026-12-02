using System.Diagnostics;
using System.Windows.Automation;

namespace SproutShield.ChildWindows.Service;

using SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Represents a snapshot of text captured from a window.
/// </summary>
public sealed class TextSnapshot
{
    public string Source { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public DateTimeOffset CapturedAt { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Captures on-screen text from other Windows applications using UI Automation.
/// </summary>
public interface IScreenTextSource
{
    Task<TextSnapshot?> CaptureAsync(CancellationToken cancellationToken = default);
}

/// <summary>
/// UI Automation-based screen text capture.
/// </summary>
public sealed class UiAutomationTextSource : IScreenTextSource
{
    public Task<TextSnapshot?> CaptureAsync(CancellationToken cancellationToken = default)
    {
        if (!OperatingSystem.IsWindows())
            return Task.FromResult<TextSnapshot?>(null);

        return Task.Run(() =>
        {
            try
            {
                var foreground = AutomationElement.FocusedElement;
                if (foreground is null)
                    return null;

                var processId = foreground.Current.ProcessId;
                string processName;
                try
                {
                    using var process = Process.GetProcessById(processId);
                    processName = process.ProcessName;
                }
                catch
                {
                    processName = processId.ToString(System.Globalization.CultureInfo.InvariantCulture);
                }

                var sb = new System.Text.StringBuilder();
                CollectText(foreground, sb, 2000);
                var text = sb.ToString().Trim();

                if (string.IsNullOrWhiteSpace(text))
                    return null;

                return new TextSnapshot
                {
                    Source = processName,
                    Text = text
                };
            }
            catch
            {
                return null;
            }
        }, cancellationToken);
    }

    private static void CollectText(AutomationElement element, System.Text.StringBuilder sb, int maxLength)
    {
        if (sb.Length >= maxLength)
            return;

        try
        {
            if (!string.IsNullOrWhiteSpace(element.Current.Name))
            {
                var name = element.Current.Name.Trim();
                if (sb.Length + name.Length + 1 <= maxLength)
                {
                    sb.AppendLine(name);
                }
            }

            try
            {
                if (element.TryGetCurrentPattern(ValuePattern.Pattern, out var valuePatternObj) && valuePatternObj is ValuePattern valuePattern)
                {
                    var value = valuePattern.Current.Value;
                    if (!string.IsNullOrWhiteSpace(value) && sb.Length + value.Length + 1 <= maxLength)
                    {
                        sb.AppendLine(value.Trim());
                    }
                }
            }
            catch { }

            try
            {
                var children = element.FindAll(TreeScope.Children, Condition.TrueCondition);
                foreach (AutomationElement child in children)
                {
                    if (sb.Length >= maxLength) break;
                    CollectText(child, sb, maxLength);
                }
            }
            catch { }
        }
        catch { }
    }
}
