import logging
from functools import lru_cache

import httpx
from jose import JWTError, jwt

from app.config import get_settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _fetch_jwks(jwks_url: str) -> dict:
    response = httpx.get(jwks_url, timeout=10.0)
    response.raise_for_status()
    return response.json()


def decode_supabase_jwt(token: str) -> dict:
    """Verify Supabase access tokens (ES256 JWKS or legacy HS256 secret)."""
    settings = get_settings()
    header = jwt.get_unverified_header(token)
    algorithm = header.get("alg", "HS256")

    if algorithm == "HS256":
        if not settings.supabase_jwt_secret:
            raise JWTError("SUPABASE_JWT_SECRET is not configured")
        return jwt.decode(
            token,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
        )

    if algorithm in ("ES256", "RS256"):
        if not settings.supabase_url:
            raise JWTError("SUPABASE_URL is not configured for JWKS verification")
        jwks_url = f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
        jwks = _fetch_jwks(jwks_url)
        kid = header.get("kid")
        keys = jwks.get("keys", [])
        key_data = next((k for k in keys if k.get("kid") == kid), None)
        if not key_data and keys:
            key_data = keys[0]
        if not key_data:
            raise JWTError("No matching JWKS key found")
        return jwt.decode(
            token,
            key_data,
            algorithms=[algorithm],
            audience="authenticated",
        )

    raise JWTError(f"Unsupported JWT algorithm: {algorithm}")
