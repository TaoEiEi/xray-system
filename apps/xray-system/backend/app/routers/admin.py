"""Admin endpoints — user list, create, reset. Requires role='admin'.

Admin UI (Task 14) calls these same endpoints. CLI `scripts/admin.py`
calls the underlying `auth_service` directly.
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.auth import CurrentAdminDep
from app.services import auth_service


router = APIRouter(prefix="/api/admin", tags=["admin"])


class UserInfo(BaseModel):
    identifier: str
    role: str
    must_change: bool
    created_at: str
    last_login_at: str | None


@router.get("/users", response_model=list[UserInfo])
def list_users(_: CurrentAdminDep) -> list[UserInfo]:
    return [
        UserInfo(
            identifier=u["identifier"],
            role=u["role"],
            must_change=bool(u["must_change"]),
            created_at=u["created_at"],
            last_login_at=u["last_login_at"],
        )
        for u in auth_service.list_users()
    ]


class CreateUserRequest(BaseModel):
    identifier: str = Field(..., min_length=1)
    initial_password: str = Field(..., min_length=1)
    role: Literal["doctor", "manager", "admin"] = "doctor"


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(body: CreateUserRequest, _: CurrentAdminDep) -> dict:
    try:
        auth_service.create_user(body.identifier, body.initial_password, body.role)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    return {"ok": True, "identifier": body.identifier, "must_change": True}


class ResetPasswordRequest(BaseModel):
    new_temp_password: str = Field(..., min_length=1)


@router.post("/users/{identifier}/reset")
def reset_user_password(
    identifier: str, body: ResetPasswordRequest, _: CurrentAdminDep
) -> dict:
    try:
        auth_service.reset_password(identifier, body.new_temp_password)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    return {"ok": True, "identifier": identifier, "must_change": True}
