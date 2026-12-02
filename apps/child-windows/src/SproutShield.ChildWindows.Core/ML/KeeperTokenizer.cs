using System.Globalization;
using System.Reflection;
using System.Text;

namespace SproutShield.ChildWindows.Core.ML;

/// <summary>
/// Pure C# SentencePiece tokenizer for Lighthouse Keeper.
///
/// Adapted from the Lighthouse project by Prosperity Technologies
/// (https://github.com/prosperitytechoss/lighthouse), licensed under Apache 2.0.
/// </summary>
public sealed class KeeperTokenizer
{
    private readonly Dictionary<string, int> _ids = new();
    private readonly Dictionary<string, float> _scores = new();
    private int _maxLen = 1;
    private int _unkId = 1;
    private float _unkScore = -10f;

    private static readonly Dictionary<int, int[]> Overrides;

    static KeeperTokenizer()
    {
        Overrides = new Dictionary<int, int[]>();
        var table = LoadOverrideTable();
        foreach (var entry in table.Split(','))
        {
            var parts = entry.Split(':');
            if (parts.Length != 2) continue;
            var key = int.Parse(parts[0], CultureInfo.InvariantCulture);
            var values = parts[1]
                .Split('.', StringSplitOptions.RemoveEmptyEntries)
                .Select(x => int.Parse(x, NumberStyles.HexNumber, CultureInfo.InvariantCulture))
                .ToArray();
            Overrides[key] = values;
        }
    }

    public KeeperTokenizer(byte[] spm)
    {
        float minScore = float.MaxValue;
        int pos = 0;
        int index = 0;
        while (pos < spm.Length)
        {
            (uint tag, pos) = VarInt(spm, pos);
            int field = (int)(tag >> 3);
            int wire = (int)(tag & 7);
            switch (wire)
            {
                case 0:
                    (_, pos) = VarInt(spm, pos);
                    break;
                case 1:
                    pos += 8;
                    break;
                case 5:
                    pos += 4;
                    break;
                case 2:
                    (uint len, int p2) = VarInt(spm, pos);
                    int end = p2 + (int)len;
                    if (field == 1)
                    {
                        var (piece, score, type) = ParsePiece(spm, p2, end);
                        switch (type)
                        {
                            case 1:
                            case 4:
                                _ids[piece] = index;
                                _scores[piece] = type == 4 ? 0f : score;
                                _maxLen = Math.Max(_maxLen, CountCodePoints(piece));
                                if (type == 1) minScore = Math.Min(minScore, score);
                                break;
                            case 2:
                                _unkId = index;
                                break;
                        }
                        index++;
                    }
                    pos = end;
                    break;
                default:
                    throw new ArgumentException($"Bad SentencePiece protobuf tag at {pos}");
            }
        }
        _unkScore = minScore - 10f;
    }

    public string Normalize(string text)
    {
        var nfkc = text.Normalize(NormalizationForm.FormKC);
        var sb = new StringBuilder(nfkc.Length);
        bool space = true;
        for (int i = 0; i < nfkc.Length;)
        {
            int cp = char.ConvertToUtf32(nfkc, i);
            i += char.GetUnicodeCategory(nfkc[i]) == UnicodeCategory.Surrogate ? 2 : 1;

            if (!Overrides.TryGetValue(cp, out var mapped))
            {
                var lowered = new string(char.ConvertFromUtf32(cp)).ToLowerInvariant();
                mapped = new[] { lowered.EnumerateRunes().FirstOrDefault().Value };
            }

            foreach (int m in mapped)
            {
                if (m == 0x20)
                {
                    if (!space)
                    {
                        sb.Append(' ');
                        space = true;
                    }
                }
                else
                {
                    AppendCodePoint(sb, m);
                    space = false;
                }
            }
        }

        var trimmed = sb.ToString().TrimEnd(' ');
        if (string.IsNullOrEmpty(trimmed))
            return trimmed;
        return "\u2581" + trimmed.Replace(' ', '\u2581');
    }

    public long[] Encode(string text, int maxTokens = LighthouseConfig.MaxTokens - 1)
    {
        var normalized = Normalize(text);
        if (string.IsNullOrEmpty(normalized))
            return Array.Empty<long>();

        var cps = normalized.EnumerateRunes().Select(r => r.Value).ToArray();
        int n = cps.Length;
        var best = new float[n + 1];
        Array.Fill(best, float.NegativeInfinity);
        var from = new int[n + 1];
        var pieceIds = new int[n + 1];
        best[0] = 0f;

        var sb = new StringBuilder();
        for (int i = 0; i < n; i++)
        {
            if (best[i] == float.NegativeInfinity) continue;
            sb.Clear();
            bool single = false;
            for (int len = 1; len <= Math.Min(_maxLen, n - i); len++)
            {
                AppendCodePoint(sb, cps[i + len - 1]);
                var key = sb.ToString();
                if (!_ids.TryGetValue(key, out var id))
                    continue;
                if (len == 1) single = true;
                var score = best[i] + _scores[key];
                if (score > best[i + len])
                {
                    best[i + len] = score;
                    from[i + len] = i;
                    pieceIds[i + len] = id;
                }
            }
            if (!single)
            {
                var score = best[i] + _unkScore;
                if (score > best[i + 1])
                {
                    best[i + 1] = score;
                    from[i + 1] = i;
                    pieceIds[i + 1] = _unkId;
                }
            }
        }

        var rev = new List<int>();
        int j = n;
        while (j > 0)
        {
            rev.Add(pieceIds[j]);
            j = from[j];
        }

        var output = new List<long>(rev.Count + 1) { LighthouseConfig.BosId };
        for (int k = rev.Count - 1; k >= 0; k--)
        {
            var id = rev[k];
            if (id == _unkId && output.Count > 1 && output[^1] == _unkId)
                continue;
            output.Add(id);
            if (output.Count > maxTokens)
                break;
        }

        return output.ToArray();
    }

    private static (string piece, float score, int type) ParsePiece(byte[] b, int start, int end)
    {
        string piece = string.Empty;
        float score = 0f;
        int type = 1;
        int p = start;
        while (p < end)
        {
            (uint tag, p) = VarInt(b, p);
            int field = (int)(tag >> 3);
            int wire = (int)(tag & 7);
            switch (wire)
            {
                case 0:
                    (uint v, p) = VarInt(b, p);
                    if (field == 3) type = (int)v;
                    break;
                case 5:
                    int bits = b[p]
                        | (b[p + 1] << 8)
                        | (b[p + 2] << 16)
                        | (b[p + 3] << 24);
                    if (field == 2) score = BitConverter.ToSingle(BitConverter.GetBytes(bits), 0);
                    p += 4;
                    break;
                case 2:
                    (uint len, int p2) = VarInt(b, p);
                    if (field == 1) piece = Encoding.UTF8.GetString(b, p2, (int)len);
                    p = p2 + (int)len;
                    break;
                case 1:
                    p += 8;
                    break;
            }
        }
        return (piece, score, type);
    }

    private static (uint value, int nextPos) VarInt(byte[] b, int start)
    {
        uint result = 0;
        int shift = 0;
        int p = start;
        while (true)
        {
            byte x = b[p++];
            result |= (uint)((x & 0x7f) << shift);
            if ((x & 0x80) == 0) return (result, p);
            shift += 7;
        }
    }

    private static int CountCodePoints(string s)
    {
        int count = 0;
        for (int i = 0; i < s.Length; i += char.IsSurrogatePair(s, i) ? 2 : 1)
            count++;
        return count;
    }

    private static void AppendCodePoint(StringBuilder sb, int cp)
    {
        if (cp <= char.MaxValue)
        {
            sb.Append((char)cp);
        }
        else
        {
            sb.Append(char.ConvertFromUtf32(cp));
        }
    }

    private static string LoadOverrideTable()
    {
        var assembly = typeof(KeeperTokenizer).Assembly;
        var resourceName = assembly.GetManifestResourceNames()
            .FirstOrDefault(n => n.EndsWith("keeper-norm-table.txt", StringComparison.OrdinalIgnoreCase));
        if (resourceName is null)
            return string.Empty;
        using var stream = assembly.GetManifestResourceStream(resourceName);
        if (stream is null)
            return string.Empty;
        using var reader = new StreamReader(stream, Encoding.UTF8);
        return reader.ReadToEnd();
    }
}
