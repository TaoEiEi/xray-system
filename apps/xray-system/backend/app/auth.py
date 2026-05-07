"""Auth dependencies — extracts the current user from a JWT bearer token.

Replaces the Task 10 mock that accepted any bearer. Issuing JWTs is in
`app/services/auth_service.py`; this module consumes them.
"""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel

from app.services.auth_service import decode_token, get_user


class CurrentUser(BaseModel):
    identifier: str
    role: Literal["doctor", "manager", "admin"]
    # Populated from user_credentials on each request — always fresh,
    # never stale from a JWT claim. None for manager/admin accounts.
    doctor_xray_code: str | None = None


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
    if not identifier or role not in ("doctor", "manager", "admin"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token claims",
        )
    # Fresh DB lookup — keeps doctor_xray_code current and enforces is_active.
    row = get_user(identifier)
    if not row or not row["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    doctor_xray_code = row["doctor_xray_code"]
    return CurrentUser(identifier=identifier, role=role, doctor_xray_code=doctor_xray_code)


async def require_admin(
    user: Annotated[CurrentUser, Depends(require_user)],
) -> CurrentUser:
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin role required",
        )
    return user


async def require_manager(
    user: Annotated[CurrentUser, Depends(require_user)],
) -> CurrentUser:
    """Strict manager-only — used for payment execute.

    Intentionally excludes admin: separation of duties means whoever
    holds user-management authority cannot also authorize payroll.
    """
    if user.role != "manager":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Manager role required",
        )
    return user


async def require_manager_or_admin(
    user: Annotated[CurrentUser, Depends(require_user)],
) -> CurrentUser:
    """View-level gate for cross-doctor and payment-preview pages."""
    if user.role not in ("manager", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Manager or admin role required",
        )
    return user


async def require_doctor_or_manager(
    user: Annotated[CurrentUser, Depends(require_user)],
) -> CurrentUser:
    """Manual-resolve gate: doctors act on their own cases, managers on any.
    Admin is intentionally excluded — system maintenance ≠ payroll authority.
    """
    if user.role not in ("doctor", "manager"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctor or manager role required",
        )
    return user


CurrentUserDep = Annotated[CurrentUser, Depends(require_user)]
CurrentAdminDep = Annotated[CurrentUser, Depends(require_admin)]
CurrentManagerDep = Annotated[CurrentUser, Depends(require_manager)]
CurrentManagerOrAdminDep = Annotated[CurrentUser, Depends(require_manager_or_admin)]
CurrentDoctorOrManagerDep = Annotated[CurrentUser, Depends(require_doctor_or_manager)]
