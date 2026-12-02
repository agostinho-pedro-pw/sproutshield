using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SproutShield.ChildWindows.Core.Configuration;
using SproutShield.ChildWindows.Core.Models;

namespace SproutShield.ChildWindows.Core.Api;

/// <summary>
/// Production HTTP client for the SproutShield backend.
/// </summary>
public sealed class SproutShieldApiClient : ISproutShieldApiClient
{
    private readonly HttpClient _httpClient;
    private readonly AgentSettings _settings;
    private readonly ILogger<SproutShieldApiClient> _logger;
    private string? _accessToken;

    public SproutShieldApiClient(HttpClient httpClient, IOptions<AgentSettings> options, ILogger<SproutShieldApiClient> logger)
    {
        _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
        _settings = options?.Value ?? throw new ArgumentNullException(nameof(options));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));

        _httpClient.BaseAddress = BuildBaseUri(_settings.BaseUrl);
        _httpClient.DefaultRequestHeaders.Add("Accept", "application/json");
    }

    public void SetAccessToken(string accessToken)
    {
        _accessToken = accessToken;
    }

    public void SetBaseUrl(string baseUrl)
    {
        _httpClient.BaseAddress = BuildBaseUri(baseUrl);
    }

    public async Task<PairingResult> PairAsync(string pairingCode, string deviceName, CancellationToken cancellationToken = default)
    {
        var request = new PairDeviceRequest
        {
            PairingCode = pairingCode,
            DeviceName = deviceName,
        };

        var response = await _httpClient.PostAsJsonAsync($"/api/v1/devices/pair", request, cancellationToken);
        await ThrowIfErrorAsync(response, cancellationToken);

        var result = await response.Content.ReadFromJsonAsync<PairingResult>(cancellationToken: cancellationToken);
        if (result is null)
            throw new InvalidOperationException("Backend returned an empty pairing response.");

        return result;
    }

    public async Task<Policy> GetPolicyAsync(string deviceId, CancellationToken cancellationToken = default)
    {
        var response = await _httpClient.GetAsync($"/api/v1/devices/{Uri.EscapeDataString(deviceId)}/policy", cancellationToken);
        await ThrowIfErrorAsync(response, cancellationToken);

        var policy = await response.Content.ReadFromJsonAsync<Policy>(cancellationToken: cancellationToken);
        return policy ?? new Policy();
    }

    public async Task<bool> PostLocationAsync(string deviceId, LocationUpdate location, CancellationToken cancellationToken = default)
    {
        var response = await _httpClient.PostAsJsonAsync(
            $"/api/v1/devices/{Uri.EscapeDataString(deviceId)}/location",
            location,
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Location update failed: {StatusCode} {Reason}", (int)response.StatusCode, response.ReasonPhrase);
            return false;
        }

        return true;
    }

    public async Task<bool> CheckInAsync(string deviceId, CancellationToken cancellationToken = default)
    {
        var response = await _httpClient.PostAsync(
            $"/api/v1/devices/{Uri.EscapeDataString(deviceId)}/check-in",
            null,
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Check-in failed: {StatusCode} {Reason}", (int)response.StatusCode, response.ReasonPhrase);
            return false;
        }

        return true;
    }

    public async Task<AlertResponse?> PostAlertAsync(string deviceId, AlertPayload alert, CancellationToken cancellationToken = default)
    {
        var response = await _httpClient.PostAsJsonAsync(
            $"/api/v1/devices/{Uri.EscapeDataString(deviceId)}/alerts",
            alert,
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Alert ingestion failed: {StatusCode} {Reason}", (int)response.StatusCode, response.ReasonPhrase);
            return null;
        }

        return await response.Content.ReadFromJsonAsync<AlertResponse>(cancellationToken: cancellationToken);
    }

    private async Task<HttpResponseMessage> SendAuthorizedAsync(Func<HttpRequestMessage> requestFactory, CancellationToken cancellationToken)
    {
        var request = requestFactory();
        if (!string.IsNullOrEmpty(_accessToken))
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _accessToken);

        var response = await _httpClient.SendAsync(request, cancellationToken);
        await ThrowIfErrorAsync(response, cancellationToken);
        return response;
    }

    private static async Task ThrowIfErrorAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        if (response.IsSuccessStatusCode)
            return;

        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        throw new SproutShieldApiException(
            $"Request to {response.RequestMessage?.RequestUri} failed with {(int)response.StatusCode}: {body}",
            response.StatusCode,
            body);
    }

    private static Uri BuildBaseUri(string baseUrl)
    {
        var trimmed = (baseUrl ?? "http://localhost:8000").TrimEnd('/');
        return new Uri(trimmed, UriKind.Absolute);
    }
}

public sealed class SproutShieldApiException : Exception
{
    public System.Net.HttpStatusCode StatusCode { get; }
    public string ResponseBody { get; }

    public SproutShieldApiException(string message, System.Net.HttpStatusCode statusCode, string responseBody)
        : base(message)
    {
        StatusCode = statusCode;
        ResponseBody = responseBody;
    }
}
