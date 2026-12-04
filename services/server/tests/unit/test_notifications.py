import httpx

from app.core.config import Settings
from app.core.notifications import AlertNotification, NotificationService, severity_meets_threshold


def _sample_alert(severity: str = "high", category: str = "bullying", device_id: str = "dev-1") -> AlertNotification:
    return AlertNotification(
        alert_id="alert-1",
        device_id=device_id,
        device_name="ZAC-LAPTOP",
        category=category,
        severity=severity,
        summary="Bullying detected in discord",
        confidence=0.91,
    )


def test_severity_threshold_ordering():
    assert severity_meets_threshold("high", "high") is True
    assert severity_meets_threshold("review", "high") is False
    assert severity_meets_threshold("review", "review") is True
    assert severity_meets_threshold("high", "review") is True
    assert severity_meets_threshold("low", "medium") is False


def test_ntfy_sends_expected_headers_and_respects_cooldown():
    now = [1000.0]
    calls: list[tuple[str, dict]] = []

    def fake_post(url: str, **kwargs) -> httpx.Response:
        calls.append((url, kwargs))
        return httpx.Response(200)

    cfg = Settings(
        notify_enabled=True,
        notify_ntfy_url="https://ntfy.sh/test-topic",
        notify_ntfy_token="tk_secret",
        notify_dashboard_url="http://192.168.1.136/dashboard/alerts",
        notify_min_severity="high",
        notify_cooldown_seconds=120,
    )
    svc = NotificationService(config=cfg, clock=lambda: now[0], http_post=fake_post)

    # Below threshold -> skipped
    assert svc.notify_alert(_sample_alert(severity="low")) is False
    assert len(calls) == 0

    # Meets threshold -> sent with proper ntfy headers
    assert svc.notify_alert(_sample_alert(severity="high")) is True
    assert len(calls) == 1
    url, kwargs = calls[0]
    assert url == "https://ntfy.sh/test-topic"
    assert kwargs["headers"]["Authorization"] == "Bearer tk_secret"
    assert kwargs["headers"]["Priority"] == "urgent"
    assert kwargs["headers"]["Click"] == "http://192.168.1.136/dashboard/alerts"
    assert "ZAC-LAPTOP" in kwargs["headers"]["Title"]

    # Immediate repeat for same (device, category) -> throttled by cooldown
    now[0] += 30.0
    assert svc.notify_alert(_sample_alert(severity="high")) is False
    assert len(calls) == 1

    # Different category on same device -> allowed
    assert svc.notify_alert(_sample_alert(severity="high", category="grooming")) is True
    assert len(calls) == 2

    # After cooldown -> allowed again
    now[0] += 130.0
    assert svc.notify_alert(_sample_alert(severity="high", category="bullying")) is True
    assert len(calls) == 3


def test_webhook_sends_json_and_handles_errors_gracefully():
    calls: list[tuple[str, dict]] = []

    def fake_post(url: str, **kwargs) -> httpx.Response:
        calls.append((url, kwargs))
        return httpx.Response(204)

    cfg = Settings(
        notify_enabled=True,
        notify_webhook_url="https://hooks.example.com/alerts",
        notify_min_severity="review",
    )
    svc = NotificationService(config=cfg, http_post=fake_post)
    assert svc.notify_alert(_sample_alert(severity="review")) is True
    assert len(calls) == 1
    assert calls[0][1]["json"]["event"] == "sproutshield.alert"
    assert calls[0][1]["json"]["device_name"] == "ZAC-LAPTOP"

    # Network exception must not crash
    def failing_post(url: str, **kwargs) -> httpx.Response:
        raise httpx.ConnectError("unreachable")

    svc_fail = NotificationService(config=cfg, http_post=failing_post)
    assert svc_fail.notify_alert(_sample_alert(severity="high")) is False
