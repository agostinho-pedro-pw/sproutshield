using System.Text;
using System.Text.RegularExpressions;

namespace SproutShield.ChildWindows.Core.ML;

public readonly record struct RollingTextWindowResult(string WindowText, bool HasNewContent);

/// <summary>
/// Maintains a bounded rolling buffer of recent unique text snippets per source
/// so multi-turn chat context is preserved across screen captures without duplicating
/// overlapping visible lines.
/// </summary>
public sealed class RollingTextWindow
{
    private readonly int _maxEntriesPerSource;
    private readonly int _maxSources;
    private readonly TimeSpan _maxAge;
    private readonly Func<DateTimeOffset> _clock;
    private readonly object _lock = new();
    private readonly Dictionary<string, SourceBuffer> _buffers = new(StringComparer.OrdinalIgnoreCase);

    public RollingTextWindow(
        int maxEntriesPerSource = 12,
        TimeSpan? maxAge = null,
        int maxSources = 10,
        Func<DateTimeOffset>? clock = null)
    {
        _maxEntriesPerSource = Math.Max(1, maxEntriesPerSource);
        _maxAge = maxAge ?? TimeSpan.FromMinutes(5);
        _maxSources = Math.Max(1, maxSources);
        _clock = clock ?? (() => DateTimeOffset.UtcNow);
    }

    public RollingTextWindowResult Append(string source, string rawText, int maxLength = 2000)
    {
        if (string.IsNullOrWhiteSpace(source) || string.IsNullOrWhiteSpace(rawText))
            return new RollingTextWindowResult(string.Empty, false);

        var effectiveMaxLength = Math.Max(1, maxLength);
        var now = _clock();

        lock (_lock)
        {
            if (!_buffers.TryGetValue(source, out var buffer))
            {
                EvictOldestSourceIfNeeded();
                buffer = new SourceBuffer();
                _buffers[source] = buffer;
            }

            buffer.LastUpdated = now;
            PruneExpired(buffer, now);

            var existingKeys = new HashSet<string>(
                buffer.Entries.Select(e => e.NormalizedKey),
                StringComparer.Ordinal);

            var addedAny = false;
            foreach (var rawLine in rawText.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries))
            {
                var trimmed = rawLine.Trim();
                if (trimmed.Length == 0)
                    continue;

                var key = NormalizeKey(trimmed);
                if (key.Length == 0 || !existingKeys.Add(key))
                    continue;

                buffer.Entries.Add(new WindowEntry(trimmed, key, now));
                addedAny = true;
            }

            while (buffer.Entries.Count > _maxEntriesPerSource)
                buffer.Entries.RemoveAt(0);

            TrimToMaxLength(buffer, effectiveMaxLength);

            var combined = JoinEntries(buffer.Entries);
            return new RollingTextWindowResult(combined, addedAny);
        }
    }

    public void Clear()
    {
        lock (_lock)
            _buffers.Clear();
    }

    public void ClearSource(string source)
    {
        if (string.IsNullOrWhiteSpace(source))
            return;

        lock (_lock)
            _buffers.Remove(source);
    }

    private void PruneExpired(SourceBuffer buffer, DateTimeOffset now)
    {
        var cutoff = now - _maxAge;
        buffer.Entries.RemoveAll(e => e.Timestamp < cutoff);
    }

    private void EvictOldestSourceIfNeeded()
    {
        if (_buffers.Count < _maxSources)
            return;

        string? oldestKey = null;
        var oldestTime = DateTimeOffset.MaxValue;
        foreach (var kvp in _buffers)
        {
            if (kvp.Value.LastUpdated < oldestTime)
            {
                oldestTime = kvp.Value.LastUpdated;
                oldestKey = kvp.Key;
            }
        }

        if (oldestKey is not null)
            _buffers.Remove(oldestKey);
    }

    private static void TrimToMaxLength(SourceBuffer buffer, int maxLength)
    {
        while (buffer.Entries.Count > 1 && TotalLength(buffer.Entries) > maxLength)
            buffer.Entries.RemoveAt(0);

        if (buffer.Entries.Count == 1 && buffer.Entries[0].Text.Length > maxLength)
        {
            var entry = buffer.Entries[0];
            var truncated = entry.Text[^maxLength..];
            buffer.Entries[0] = entry with { Text = truncated, NormalizedKey = NormalizeKey(truncated) };
        }
    }

    private static int TotalLength(List<WindowEntry> entries)
    {
        if (entries.Count == 0)
            return 0;

        var total = 0;
        for (int i = 0; i < entries.Count; i++)
        {
            if (i > 0) total += 1; // '\n'
            total += entries[i].Text.Length;
        }
        return total;
    }

    private static string JoinEntries(List<WindowEntry> entries)
    {
        if (entries.Count == 0)
            return string.Empty;

        var sb = new StringBuilder();
        for (int i = 0; i < entries.Count; i++)
        {
            if (i > 0) sb.Append('\n');
            sb.Append(entries[i].Text);
        }
        return sb.ToString();
    }

    private static string NormalizeKey(string text)
    {
        var lowered = text.ToLowerInvariant();
        return Regex.Replace(lowered, @"\s+", " ").Trim();
    }

    private sealed class SourceBuffer
    {
        public List<WindowEntry> Entries { get; } = new();
        public DateTimeOffset LastUpdated { get; set; }
    }

    private sealed record WindowEntry(string Text, string NormalizedKey, DateTimeOffset Timestamp);
}
