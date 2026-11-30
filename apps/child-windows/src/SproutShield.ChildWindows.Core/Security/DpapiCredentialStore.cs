using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace SproutShield.ChildWindows.Core.Security;

/// <summary>
/// Credential store that protects the pairing blob with Windows DPAPI for the current user
/// and persists it to the local application data folder.
///
/// This is a safe default on Windows: DPAPI handles key management and the data is only
/// decryptable by the same Windows user profile that encrypted it.
/// </summary>
public sealed class DpapiCredentialStore : ICredentialStore
{
    private readonly string _filePath;
    private readonly ILogger<DpapiCredentialStore>? _logger;

    public DpapiCredentialStore(string filePath, ILogger<DpapiCredentialStore>? logger = null)
    {
        _filePath = filePath ?? throw new ArgumentNullException(nameof(filePath));
        _logger = logger;
    }

    public bool IsAvailable => OperatingSystem.IsWindows();

    public Task SaveAsync(CredentialSet credentials, CancellationToken cancellationToken = default)
    {
        if (!IsAvailable)
            throw new PlatformNotSupportedException("DPAPI is only available on Windows.");

        var json = JsonSerializer.Serialize(credentials);
        var bytes = Encoding.UTF8.GetBytes(json);

#pragma warning disable CA1416 // Validate platform compatibility
        var encrypted = ProtectedData.Protect(bytes, null, DataProtectionScope.CurrentUser);
#pragma warning restore CA1416

        Directory.CreateDirectory(Path.GetDirectoryName(_filePath)!);
        return File.WriteAllBytesAsync(_filePath, encrypted, cancellationToken);
    }

    public Task<CredentialSet?> LoadAsync(CancellationToken cancellationToken = default)
    {
        if (!IsAvailable)
            throw new PlatformNotSupportedException("DPAPI is only available on Windows.");

        if (!File.Exists(_filePath))
            return Task.FromResult<CredentialSet?>(null);

        return Task.Run(() =>
        {
            try
            {
                var encrypted = File.ReadAllBytes(_filePath);
#pragma warning disable CA1416 // Validate platform compatibility
                var decrypted = ProtectedData.Unprotect(encrypted, null, DataProtectionScope.CurrentUser);
#pragma warning restore CA1416
                var json = Encoding.UTF8.GetString(decrypted);
                return JsonSerializer.Deserialize<CredentialSet>(json);
            }
            catch (Exception ex)
            {
                _logger?.LogError(ex, "Failed to load or decrypt stored credentials.");
                return null;
            }
        }, cancellationToken);
    }

    public Task ClearAsync(CancellationToken cancellationToken = default)
    {
        if (!IsAvailable)
            throw new PlatformNotSupportedException("DPAPI is only available on Windows.");

        if (File.Exists(_filePath))
            File.Delete(_filePath);

        return Task.CompletedTask;
    }
}
