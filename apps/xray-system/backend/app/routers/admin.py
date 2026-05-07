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
    display_name: str | None
    doctor_xray_code: str | None
    is_active: bool
    created_at: str
    last_login_at: str | None


@router.get("/users", response_model=list[UserInfo])
def list_users(_: CurrentAdminDep) -> list[UserInfo]:
    return [
        UserInfo(
            identifier=u["identifier"],
            role=u["role"],
            must_change=bool(u["must_change"]),
            display_name=u.get("display_name"),
            doctor_xray_code=u.get("doctor_xray_code"),
            is_active=bool(u["is_active"]),
            created_at=u["created_at"],
            last_login_at=u["last_login_at"],
        )
        for u in auth_service.list_users()
    ]


class CreateUserRequest(BaseModel):
    identifier: str = Field(..., min_length=1)
    initial_password: str = Field(..., min_length=1)
    role: Literal["doctor", "manager", "admin"] = "doctor"
    display_name: str | None = None
    doctor_xray_code: str | None = None


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(body: CreateUserRequest, _: CurrentAdminDep) -> dict:
    try:
        auth_service.create_user(
            body.identifier,
            body.initial_password,
            body.role,
            display_name=body.display_name,
            doctor_xray_code=body.doctor_xray_code,
        )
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


class UpdateUserRequest(BaseModel):
    display_name: str | None = None
    doctor_xray_code: str | None = None


@router.patch("/users/{identifier}")
def update_user(
    identifier: str, body: UpdateUserRequest, _: CurrentAdminDep
) -> dict:
    try:
        auth_service.update_user(
            identifier,
            display_name=body.display_name,
            doctor_xray_code=body.doctor_xray_code,
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    return {"ok": True, "identifier": identifier}


@router.delete("/users/{identifier}", status_code=status.HTTP_200_OK)
def deactivate_user(
    identifier: str, admin: CurrentAdminDep
) -> dict:
    if identifier == admin.identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate your own account",
        )
    try:
        auth_service.deactivate_user(identifier)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    return {"ok": True, "identifier": identifier}


@router.post("/users/{identifier}/reactivate", status_code=status.HTTP_200_OK)
def reactivate_user(identifier: str, _: CurrentAdminDep) -> dict:
    try:
        auth_service.reactivate_user(identifier)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    return {"ok": True, "identifier": identifier}
