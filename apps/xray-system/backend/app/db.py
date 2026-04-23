"""Database connection helpers for MOR (billing) and PCC (clinical).

Important: OPENSSL_CONF must be set *before* any library (including
FastAPI/uvicorn/starlette) triggers Python's `ssl` module, which
initializes libssl. Because FastAPI is imported before this module in
many code paths, the authoritative env-var setup lives in `run.py` at
the process entrypoint. This module keeps a defensive fallback for
scripts that import `app.db` directly (e.g., tests or ad-hoc REPL).
"""

from __future__ import annotations

import os

from app.config import BACKEND_ROOT, settings


# Defensive fallback — primary setup is in run.py. Harmless if libssl
# has already initialized; the real fix is to load run.py first.
_LEGACY_CONF = BACKEND_ROOT / "openssl_legacy.cnf"
if _LEGACY_CONF.exists() and "OPENSSL_CONF" not in os.environ:
    os.environ["OPENSSL_CONF"] = str(_LEGACY_CONF)

import pyodbc  # noqa: E402 — intentional late import


def _conn_string(
    host: str, port: int, db: str, user: str, pwd: str, encrypt: str
) -> str:
    return (
        "DRIVER={ODBC Driver 18 for SQL Server};"
        f"SERVER={host},{port};DATABASE={db};"
        f"UID={user};PWD={pwd};"
        f"Encrypt={encrypt};"
        f"TrustServerCertificate={settings.mssql_trust_server_cert};"
    )


def connect_mor() -> pyodbc.Connection:
    return pyodbc.connect(
        _conn_string(
            settings.mssql_mor_host,
            settings.mssql_mor_port,
            settings.mssql_mor_db,
            settings.mssql_mor_user,
            settings.mssql_mor_pwd,
            settings.mssql_mor_encrypt,
        ),
        timeout=10,
    )


def connect_pcc() -> pyodbc.Connection:
    return pyodbc.connect(
        _conn_string(
            settings.mssql_pcc_host,
            settings.mssql_pcc_port,
            settings.mssql_pcc_db,
            settings.mssql_pcc_user,
            settings.mssql_pcc_pwd,
            settings.mssql_pcc_encrypt,
        ),
        timeout=10,
    )


def ping_mor() -> bool:
    try:
        with connect_mor() as cxn:
            cxn.cursor().execute("SELECT 1").fetchone()
        return True
    except Exception:
        return False


def ping_pcc() -> bool:
    try:
        with connect_pcc() as cxn:
            cxn.cursor().execute("SELECT 1").fetchone()
        return True
    except Exception:
        return False
