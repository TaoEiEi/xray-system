"""Env-driven configuration for the CUSDC X-Ray backend.

Loads .env from the backend root.

APP_MODE controls whether the backend talks to real MSSQL (prod) or
serves synthetic fixtures (dev). Dev mode makes MSSQL_* values optional
so a development machine doesn't need to hold clinic credentials.
"""

from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Data-source mode
    app_mode: Literal["dev", "prod"] = "dev"

    # MOR (billing) — optional in dev, required at prod deploy time
    mssql_mor_host: str = ""
    mssql_mor_port: int = 1433
    mssql_mor_db: str = "cudent_staging"
    mssql_mor_user: str = ""
    mssql_mor_pwd: str = ""
    mssql_mor_encrypt: str = "optional"

    # PCC (clinical) — optional in dev
    mssql_pcc_host: str = ""
    mssql_pcc_port: int = 1433
    mssql_pcc_db: str = "dentdms"
    mssql_pcc_user: str = ""
    mssql_pcc_pwd: str = ""
    mssql_pcc_encrypt: str = "no"

    mssql_trust_server_cert: str = "yes"

    # CORS — the Vite dev server origins we serve. Add any LAN/mDNS
    # hostname the browser may use to reach the Vite dev server here.
    cors_origins: list[str] = [
        "http://100.126.234.79:5173",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://server:5173",
        "http://server.local:5173",
    ]

    # Cases query window (days back from today)
    cases_default_lookback_days: int = 60

    # Auth / JWT — Task 12. Required in .env (no fallback default).
    jwt_secret: str
    jwt_expire_hours: int = 24
    password_min_length: int = 8

    # Text shown in the "forgot password?" modal. Edit in .env.
    admin_contact_text: str = (
        "ติดต่อผู้ดูแลระบบเพื่อรีเซ็ตรหัสผ่าน (แทนที่ข้อความนี้ด้วยข้อมูลติดต่อจริง)"
    )

    # Only cases with registed_date >= this date are eligible for
    # payment preview. Cases registered earlier were paid by the old
    # system and must not be re-paid.
    payment_cutoff_date: date = date(2026, 5, 1)


settings = Settings()
