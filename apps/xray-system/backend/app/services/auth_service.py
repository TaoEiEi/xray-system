"""Auth service — password hashing, JWT issuance, user CRUD.

Keeps all auth logic in one module so the CLI (`scripts/admin.py`) and
the HTTP layer (`app/routers/auth.py`, `app/routers/admin.py`) share
the same helpers.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Literal

import bcrypt
from jose import JWTError, jwt

from app.config import settings
from app.db_app import app_db_connection, init_app_db


Role = Literal["doctor", "manager", "admin"]


_BCRYPT_ROUNDS = 12
_BCRYPT_MAX_BYTES = 72  # bcrypt hard limit; longer input silently truncates


# ── Password hashing ────────────────────────────────────────────


def hash_password(plain: str) -> str:
    pw = plain.encode("utf-8")[:_BCRYPT_MAX_BYTES]
    return bcrypt.hashpw(pw, bcrypt.gensalt(rounds=_BCRYPT_ROUNDS)).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain.encode("utf-8")[:_BCRYPT_MAX_BYTES],
            hashed.encode("utf-8"),
        )
    except ValueError:
        return False


# ── JWT ─────────────────────────────────────────────────────────


def create_access_token(sub: str, role: Role) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": sub,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=settings.jwt_expire_hours)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    except JWTError:
        return None


# ── User CRUD ───────────────────────────────────────────────────


def _check_password_policy(pw: str) -> None:
    if len(pw) < settings.password_min_length:
        raise ValueError(
            f"Password must be at least {settings.password_min_length} characters"
        )


def get_user(identifier: str) -> sqlite3.Row | None:
    with app_db_connection() as conn:
        cur = conn.execute(
            "SELECT * FROM user_credentials WHERE identifier = ?", (identifier,)
        )
        return cur.fetchone()


def user_exists(identifier: str) -> bool:
    return get_user(identifier) is not None


def admin_exists() -> bool:
    with app_db_connection() as conn:
        cur = conn.execute(
            "SELECT 1 FROM user_credentials WHERE role = 'admin' LIMIT 1"
        )
        return cur.fetchone() is not None


def create_user(
    identifier: str,
    password: str,
    role: Role,
    display_name: str | None = None,
    doctor_xray_code: str | None = None,
) -> None:
    init_app_db()
    if user_exists(identifier):
        raise ValueError(f"User '{identifier}' already exists")
    if role == "doctor" and not doctor_xray_code:
        raise ValueError("doctor_xray_code is required for doctor accounts")
    _check_password_policy(password)
    hashed = hash_password(password)
    with app_db_connection() as conn:
        conn.execute(
            "INSERT INTO user_credentials "
            "(identifier, role, password_hash, must_change, display_name, doctor_xray_code) "
            "VALUES (?, ?, ?, 1, ?, ?)",
            (identifier, role, hashed, display_name or None, doctor_xray_code or None),
        )


def reset_password(identifier: str, new_password: str) -> None:
    if not user_exists(identifier):
        raise ValueError(f"User '{identifier}' does not exist")
    _check_password_policy(new_password)
    hashed = hash_password(new_password)
    with app_db_connection() as conn:
        conn.execute(
            "UPDATE user_credentials SET password_hash = ?, must_change = 1 "
            "WHERE identifier = ?",
            (hashed, identifier),
        )


def change_password(identifier: str, old_password: str, new_password: str) -> None:
    user = get_user(identifier)
    if user is None:
        raise ValueError("User not found")
    if not verify_password(old_password, user["password_hash"]):
        raise ValueError("Current password is incorrect")
    _check_password_policy(new_password)
    hashed = hash_password(new_password)
    with app_db_connection() as conn:
        conn.execute(
            "UPDATE user_credentials SET password_hash = ?, must_change = 0 "
            "WHERE identifier = ?",
            (hashed, identifier),
        )


def verify_login(identifier: str, password: str) -> sqlite3.Row | None:
    """Check password and update last_login_at on success. Returns the
    (freshly-queried) user row on success, None otherwise.
    Inactive accounts are treated identically to wrong password — no info leak.
    """
    user = get_user(identifier)
    if user is None or not verify_password(password, user["password_hash"]):
        return None
    if not user["is_active"]:
        return None
    with app_db_connection() as conn:
        conn.execute(
            "UPDATE user_credentials SET last_login_at = CURRENT_TIMESTAMP "
            "WHERE identifier = ?",
            (identifier,),
        )
    return get_user(identifier)


def deactivate_user(identifier: str) -> None:
    user = get_user(identifier)
    if user is None:
        raise ValueError(f"User '{identifier}' does not exist")
    with app_db_connection() as conn:
        conn.execute(
            "UPDATE user_credentials SET is_active = 0 WHERE identifier = ?",
            (identifier,),
        )


def reactivate_user(identifier: str) -> None:
    user = get_user(identifier)
    if user is None:
        raise ValueError(f"User '{identifier}' does not exist")
    with app_db_connection() as conn:
        conn.execute(
            "UPDATE user_credentials SET is_active = 1 WHERE identifier = ?",
            (identifier,),
        )


def update_user(
    identifier: str,
    display_name: str | None,
    doctor_xray_code: str | None,
) -> None:
    user = get_user(identifier)
    if user is None:
        raise ValueError(f"User '{identifier}' does not exist")
    if user["role"] == "doctor" and not doctor_xray_code:
        raise ValueError("doctor_xray_code is required for doctor accounts")
    with app_db_connection() as conn:
        conn.execute(
            "UPDATE user_credentials "
            "SET display_name = ?, doctor_xray_code = ? "
            "WHERE identifier = ?",
            (display_name or None, doctor_xray_code or None, identifier),
        )


def list_users() -> list[dict]:
    with app_db_connection() as conn:
        cur = conn.execute(
            "SELECT identifier, role, must_change, display_name, doctor_xray_code, "
            "is_active, created_at, last_login_at "
            "FROM user_credentials ORDER BY is_active DESC, role, identifier"
        )
        return [dict(row) for row in cur.fetchall()]
