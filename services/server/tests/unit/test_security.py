import pytest

from app.core.security import (
    create_access_token,
    decode_access_token,
    get_password_hash,
    verify_password,
)


def test_password_hashing_roundtrip():
    plain = "my-super-secret-password"
    hashed = get_password_hash(plain)
    assert verify_password(plain, hashed) is True


def test_password_hashing_rejects_wrong_password():
    plain = "my-super-secret-password"
    hashed = get_password_hash(plain)
    assert verify_password("wrong-password", hashed) is False


def test_create_and_decode_access_token():
    user_id = "user-123"
    token = create_access_token(user_id)
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == user_id


def test_decode_invalid_token_returns_none():
    assert decode_access_token("not-a-valid-token") is None


def test_decode_tampered_token_returns_none():
    token = create_access_token("user-123")
    tampered = token[:-5] + "XXXXX"
    assert decode_access_token(tampered) is None
