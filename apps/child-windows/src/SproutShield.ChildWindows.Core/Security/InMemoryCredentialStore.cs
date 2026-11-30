namespace SproutShield.ChildWindows.Core.Security;

/// <summary>
/// Non-persistent credential store intended for tests and mock mode.
/// </summary>
public sealed class InMemoryCredentialStore : ICredentialStore
{
    private CredentialSet? _credentials;

    public bool IsAvailable => true;

    public Task SaveAsync(CredentialSet credentials, CancellationToken cancellationToken = default)
    {
        _credentials = credentials;
        return Task.CompletedTask;
    }

    public Task<CredentialSet?> LoadAsync(CancellationToken cancellationToken = default)
    {
        return Task.FromResult(_credentials);
    }

    public Task ClearAsync(CancellationToken cancellationToken = default)
    {
        _credentials = null;
        return Task.CompletedTask;
    }
}
