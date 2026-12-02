using System.Globalization;
using System.Text.Json;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Logging;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Reporting;

/// <summary>
/// SQLite-backed offline alert queue.
/// </summary>
public sealed class SqliteOfflineAlertStore : IOfflineAlertStore, IDisposable
{
    private readonly string _connectionString;
    private readonly ILogger<SqliteOfflineAlertStore>? _logger;

    public SqliteOfflineAlertStore(string dbPath, ILogger<SqliteOfflineAlertStore>? logger = null)
    {
        _logger = logger;
        var directory = Path.GetDirectoryName(Path.GetFullPath(dbPath));
        if (!string.IsNullOrEmpty(directory) && !Directory.Exists(directory))
            Directory.CreateDirectory(directory);

        _connectionString = $"Data Source={dbPath};Mode=ReadWriteCreate;Cache=Shared";
        InitializeAsync().GetAwaiter().GetResult();
    }

    private async Task InitializeAsync()
    {
        await using var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync();
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = @"
            CREATE TABLE IF NOT EXISTS queued_alerts (
                id TEXT PRIMARY KEY,
                payload TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_created_at ON queued_alerts(created_at);
        ";
        await cmd.ExecuteNonQueryAsync();
    }

    public async Task EnqueueAsync(AlertPayload alert, CancellationToken cancellationToken = default)
    {
        var queued = new QueuedAlert { Payload = alert };
        await using var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = "INSERT INTO queued_alerts (id, payload, created_at) VALUES (@id, @payload, @created_at)";
        cmd.Parameters.AddWithValue("@id", queued.Id);
        cmd.Parameters.AddWithValue("@payload", JsonSerializer.Serialize(alert));
        cmd.Parameters.AddWithValue("@created_at", queued.CreatedAt.ToString("O"));
        await cmd.ExecuteNonQueryAsync(cancellationToken);
        _logger?.LogDebug("Queued alert {Category} for retry", alert.Category);
    }

    public async Task<IReadOnlyList<QueuedAlert>> DequeueAsync(CancellationToken cancellationToken = default)
    {
        var alerts = new List<QueuedAlert>();
        await using var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT id, payload, created_at FROM queued_alerts ORDER BY created_at ASC";
        await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            var payloadJson = reader.GetString(1);
            var payload = JsonSerializer.Deserialize<AlertPayload>(payloadJson);
            if (payload is null) continue;
            alerts.Add(new QueuedAlert
            {
                Id = reader.GetString(0),
                Payload = payload,
                CreatedAt = DateTimeOffset.Parse(reader.GetString(2), null, DateTimeStyles.RoundtripKind)
            });
        }
        return alerts;
    }

    public async Task RemoveAsync(QueuedAlert alert, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = "DELETE FROM queued_alerts WHERE id = @id";
        cmd.Parameters.AddWithValue("@id", alert.Id);
        await cmd.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task PruneAsync(TimeSpan maxAge, CancellationToken cancellationToken = default)
    {
        var cutoff = DateTimeOffset.UtcNow.Subtract(maxAge);
        await using var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = "DELETE FROM queued_alerts WHERE created_at < @cutoff";
        cmd.Parameters.AddWithValue("@cutoff", cutoff.ToString("O"));
        var rows = await cmd.ExecuteNonQueryAsync(cancellationToken);
        if (rows > 0)
            _logger?.LogDebug("Pruned {Count} stale queued alerts", rows);
    }

    public void Dispose()
    {
        // SqliteConnection is disposed per operation.
    }
}
