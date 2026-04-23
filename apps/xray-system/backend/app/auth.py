"""Auth dependencies — extracts the current user from a JWT bearer token.

Replaces the Task 10 mock that accepted any bearer. Issuing JWTs is in
`app/services/auth_service.py`; this module consumes them.
"""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel

from app.services.auth_service import decode_token


class CurrentUser(BaseModel):
    identifier: str
    role: Literal["doctor", "admin"]


async def require_user(
    authorization: str | None = Header(default=None),
) -> CurrentUser:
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
    claims = decode_token(token)
    if not claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    identifier = claims.get("sub")
    role = claims.get("role")
    if not identifier or role not in ("doctor", "admin"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token claims",
        )
    return CurrentUser(identifier=identifier, role=role)


async def require_admin(
    user: Annotated[CurrentUser, Depends(require_user)],
) -> CurrentUser:
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin role required",
        )
    return user


CurrentUserDep = Annotated[CurrentUser, Depends(require_user)]
CurrentAdminDep = Annotated[CurrentUser, Depends(require_admin)]
