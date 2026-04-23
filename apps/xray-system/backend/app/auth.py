"""Mock bearer-token auth for Phase 2 MVP.

Any `Authorization: Bearer <value>` header is accepted. The token value
itself is not validated. This exists purely to (a) prove the auth
pipeline works and (b) unblock the frontend from wiring real headers on
every fetch. Real JWT auth is deferred to Phase 3.

Missing or malformed headers → 401.
"""

from __future__ import annotations

from fastapi import Header, HTTPException, status


async def require_bearer(authorization: str | None = Header(default=None)) -> str:
    """FastAPI dependency — returns the raw bearer value on success."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header",
        )
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Expected 'Authorization: Bearer <token>'",
        )
    return token
