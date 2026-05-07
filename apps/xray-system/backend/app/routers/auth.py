"""Auth endpoints — login + change password.

/api/auth/login     POST  — username + password + mode → JWT + must_change
/api/auth/change-password  POST — old + new password (authenticated)
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.auth import CurrentUserDep
from app.services import auth_service


router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)
    mode: Literal["doctor", "manager", "admin"]


class LoginResponse(BaseModel):
    token: str
    role: str
    identifier: str
    name: str
    doctor_xray_code: str | None
    must_change: bool


@router.post("/login", response_model=LoginResponse)
def login(body: LoginRequest) -> LoginResponse:
    user = auth_service.verify_login(body.identifier, body.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",
        )
    if user["role"] != body.mode:
        # Don't leak whether the user exists under a different role.
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",
        )
    token = auth_service.create_access_token(
        sub=user["identifier"], role=user["role"]
    )
    return LoginResponse(
        token=token,
        role=user["role"],
        identifier=user["identifier"],
        name=user["display_name"] or user["identifier"],
        doctor_xray_code=user["doctor_xray_code"] if user["role"] == "doctor" else None,
        must_change=bool(user["must_change"]),
    )


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=1)


class ChangePasswordResponse(BaseModel):
    token: str
    must_change: bool


@router.post("/change-password", response_model=ChangePasswordResponse)
def change_password(
    body: ChangePasswordRequest, current: CurrentUserDep
) -> ChangePasswordResponse:
    try:
        auth_service.change_password(
            current.identifier, body.current_password, body.new_password
        )
    except ValueError as e:
        msg = str(e)
        code = (
            status.HTTP_401_UNAUTHORIZED
            if "Current password is incorrect" in msg
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=code, detail=msg)
    # Issue a fresh token so frontend can swap immediately.
    token = auth_service.create_access_token(
        sub=current.identifier, role=current.role
    )
    return ChangePasswordResponse(token=token, must_change=False)
