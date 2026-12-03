using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Automation;

namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// UI Automation-based screen text capture for Windows.
/// Walks the active foreground window (with bounded depth/node limits) so visible
/// chat transcripts and page text are captured, not just the focused input control.
/// </summary>
public sealed class UiAutomationTextSource : IScreenTextSource
{
    private const int MaxTreeDepth = 15;
    private const int MaxVisitedElements = 500;

    private static readonly HashSet<ControlType> IgnoredControlTypes = new()
    {
        ControlType.MenuBar,
        ControlType.Menu,
        ControlType.MenuItem,
        ControlType.ScrollBar,
        ControlType.TitleBar,
        ControlType.Thumb,
        ControlType.ToolBar,
        ControlType.StatusBar,
    };

    private int _maxTextLength = 2000;

    public int MaxTextLength
    {
        get => _maxTextLength;
        set => _maxTextLength = Math.Clamp(value, 100, 16000);
    }

    public Task<TextSnapshot?> CaptureAsync(CancellationToken cancellationToken = default)
    {
        if (!OperatingSystem.IsWindows())
            return Task.FromResult<TextSnapshot?>(null);

        var maxLength = _maxTextLength;

        return Task.Run(() =>
        {
            try
            {
                cancellationToken.ThrowIfCancellationRequested();

                var (root, processId) = GetCaptureRoot();
                if (root is null)
                    return null;

                var processName = ResolveProcessName(processId);
                var sb = new StringBuilder();
                var seenLines = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var visited = 0;

                CollectText(root, sb, seenLines, maxLength, depth: 0, ref visited, cancellationToken);

                // Ensure the focused element (e.g., an active chat compose box) is also captured
                // even if the foreground window hit the depth or element cap before reaching it.
                if (sb.Length < maxLength && !cancellationToken.IsCancellationRequested)
                {
                    try
                    {
                        var focused = AutomationElement.FocusedElement;
                        if (focused is not null && focused.Current.ProcessId == processId)
                            ExtractElementText(focused, sb, seenLines, maxLength);
                    }
                    catch
                    {
                        // Ignore transient UI Automation focus errors.
                    }
                }

                var text = sb.ToString().Trim();
                if (string.IsNullOrWhiteSpace(text))
                    return null;

                return new TextSnapshot
                {
                    Source = processName,
                    Text = text,
                };
            }
            catch (OperationCanceledException)
            {
                return null;
            }
            catch
            {
                return null;
            }
        }, cancellationToken);
    }

    private static (AutomationElement? Root, int ProcessId) GetCaptureRoot()
    {
        var hwnd = GetForegroundWindow();
        if (hwnd != IntPtr.Zero)
        {
            try
            {
                var window = AutomationElement.FromHandle(hwnd);
                if (window is not null)
                {
                    _ = GetWindowThreadProcessId(hwnd, out var pid);
                    var resolvedPid = pid != 0 ? (int)pid : window.Current.ProcessId;
                    return (window, resolvedPid);
                }
            }
            catch
            {
                // Fall back to FocusedElement below.
            }
        }

        try
        {
            var focused = AutomationElement.FocusedElement;
            if (focused is not null)
                return (focused, focused.Current.ProcessId);
        }
        catch
        {
            // No accessible element.
        }

        return (null, 0);
    }

    private static string ResolveProcessName(int processId)
    {
        if (processId <= 0)
            return "unknown";

        try
        {
            using var process = Process.GetProcessById(processId);
            return process.ProcessName;
        }
        catch
        {
            return processId.ToString(System.Globalization.CultureInfo.InvariantCulture);
        }
    }

    private static void CollectText(
        AutomationElement element,
        StringBuilder sb,
        HashSet<string> seenLines,
        int maxLength,
        int depth,
        ref int visited,
        CancellationToken cancellationToken)
    {
        if (sb.Length >= maxLength || depth > MaxTreeDepth || visited >= MaxVisitedElements || cancellationToken.IsCancellationRequested)
            return;

        visited++;

        try
        {
            if (element.Current.IsOffscreen || element.Current.IsPassword)
                return;

            var controlType = element.Current.ControlType;
            if (controlType is not null && IgnoredControlTypes.Contains(controlType))
                return;

            ExtractElementText(element, sb, seenLines, maxLength);

            if (sb.Length >= maxLength || depth == MaxTreeDepth || visited >= MaxVisitedElements)
                return;

            var walker = TreeWalker.ContentViewWalker;
            var child = walker.GetFirstChild(element);
            while (child is not null && sb.Length < maxLength && visited < MaxVisitedElements && !cancellationToken.IsCancellationRequested)
            {
                CollectText(child, sb, seenLines, maxLength, depth + 1, ref visited, cancellationToken);
                try
                {
                    child = walker.GetNextSibling(child);
                }
                catch
                {
                    break;
                }
            }
        }
        catch
        {
            // Ignore elements that disappear or deny UIA access mid-traversal.
        }
    }

    private static void ExtractElementText(
        AutomationElement element,
        StringBuilder sb,
        HashSet<string> seenLines,
        int maxLength)
    {
        if (sb.Length >= maxLength)
            return;

        try
        {
            if (element.Current.IsPassword)
                return;
        }
        catch
        {
            return;
        }

        // 1. Prefer TextPattern for rich-text / document / chat transcript containers.
        try
        {
            if (element.TryGetCurrentPattern(TextPattern.Pattern, out var textPatternObj) &&
                textPatternObj is TextPattern textPattern)
            {
                var remaining = maxLength - sb.Length;
                if (remaining > 0)
                {
                    var docText = textPattern.DocumentRange.GetText(remaining);
                    AppendLines(docText, sb, seenLines, maxLength);
                }
            }
        }
        catch
        {
            // Pattern not supported or element invalidated.
        }

        // 2. Read ValuePattern for editable controls (already guarded against IsPassword).
        try
        {
            if (sb.Length < maxLength &&
                element.TryGetCurrentPattern(ValuePattern.Pattern, out var valuePatternObj) &&
                valuePatternObj is ValuePattern valuePattern)
            {
                AppendLines(valuePattern.Current.Value, sb, seenLines, maxLength);
            }
        }
        catch
        {
            // Pattern not supported or element invalidated.
        }

        // 3. Fall back to element Name (labels, list items, chat messages).
        try
        {
            if (sb.Length < maxLength)
                AppendLines(element.Current.Name, sb, seenLines, maxLength);
        }
        catch
        {
            // Element invalidated.
        }
    }

    internal static void AppendLines(string? text, StringBuilder sb, HashSet<string> seenLines, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(text) || sb.Length >= maxLength)
            return;

        foreach (var rawLine in text.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries))
        {
            var line = rawLine.Trim();
            if (line.Length == 0 || !seenLines.Add(line))
                continue;

            var remaining = maxLength - sb.Length;
            if (remaining <= 0)
                break;

            if (sb.Length > 0)
            {
                if (remaining <= 1)
                    break;
                sb.Append('\n');
                remaining--;
            }

            if (line.Length <= remaining)
                sb.Append(line);
            else
                sb.Append(line, 0, remaining);
        }
    }

    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
