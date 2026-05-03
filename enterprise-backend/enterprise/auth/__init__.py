"""Enterprise authentication — JWT token management."""

import hashlib
import secrets
import time
from dataclasses import dataclass, field
from typing import Optional

try:
    import jwt
except ImportError:
    jwt = None  # PyJWT is a core dependency, but guard anyway


# In-memory token store for session management
_active_tokens: dict[str, dict] = {}

# Default JWT secret — should be overridden by config
_jwt_secret: Optional[str] = None
_jwt_algorithm = "HS256"
_jwt_expiry_seconds = 86400  # 24 hours


def set_jwt_secret(secret: str) -> None:
    global _jwt_secret
    _jwt_secret = secret


def _get_secret() -> str:
    global _jwt_secret
    if not _jwt_secret:
        # Generate a random secret on first use (not persistent across restarts)
        _jwt_secret = secrets.token_hex(32)
    return _jwt_secret


def hash_password(password: str) -> str:
    """Hash password using SHA-256 + salt.

    Note: For production, use bcrypt or argon2. This is a lightweight
    implementation for the enterprise prototype.
    """
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256(f"{salt}{password}".encode()).hexdigest()
    return f"{salt}${hashed}"


def verify_password(password: str, password_hash: str) -> bool:
    """Verify a password against its hash."""
    try:
        salt, hashed = password_hash.split("$", 1)
    except ValueError:
        return False
    return hashlib.sha256(f"{salt}{password}".encode()).hexdigest() == hashed


def create_token(user_id: int, username: str, role: str) -> str:
    """Create a JWT token for a user."""
    if jwt is None:
        raise RuntimeError("PyJWT not installed")

    now = int(time.time())
    payload = {
        "sub": user_id,
        "username": username,
        "role": role,
        "iat": now,
        "exp": now + _jwt_expiry_seconds,
        "jti": secrets.token_hex(8),
    }
    token = jwt.encode(payload, _get_secret(), algorithm=_jwt_algorithm)

    # Track active token
    _active_tokens[token] = {
        "user_id": user_id,
        "username": username,
        "role": role,
        "created_at": now,
    }
    return token


def verify_token(token: str) -> Optional[dict]:
    """Verify a JWT token and return the payload, or None if invalid."""
    if jwt is None:
        return None

    # Check if token is in active store
    if token not in _active_tokens:
        return None

    try:
        payload = jwt.decode(token, _get_secret(), algorithms=[_jwt_algorithm])
        return payload
    except jwt.ExpiredSignatureError:
        # Remove expired token
        _active_tokens.pop(token, None)
        return None
    except jwt.InvalidTokenError:
        return None


def revoke_token(token: str) -> bool:
    """Revoke a token (logout)."""
    return _active_tokens.pop(token, None) is not None


def revoke_all_user_tokens(user_id: int) -> int:
    """Revoke all tokens for a user."""
    revoked = 0
    to_remove = [
        t for t, info in _active_tokens.items()
        if info["user_id"] == user_id
    ]
    for t in to_remove:
        _active_tokens.pop(t)
        revoked += 1
    return revoked
