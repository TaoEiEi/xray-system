"""SQLite App DB — owns Phase 2's own state (user_credentials today,
payment_history + payment_batches in Task 13).

Phase 3 may migrate to MSSQL for operational unification, but the
schema stays small and SQLite handles clinic scale indefinitely.
Schema is applied on startup via CREATE TABLE IF NOT EXISTS — no
Alembic yet.

MOR + PCC are strictly read-only. This module is the ONLY place the
backend writes data. Do not extend db.py to write; extend this.
"""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from app.config import BACKEND_ROOT


APP_DB_DIR = BACKEND_ROOT / "data"
APP_DB_PATH = APP_DB_DIR / "cusdc_xray_app.db"


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS user_credentials (
    identifier        TEXT    PRIMARY KEY,
    role              TEXT    NOT NULL CHECK (role IN ('doctor', 'manager', 'admin')),
    password_hash     TEXT    NOT NULL,
    must_change       INTEGER NOT NULL DEFAULT 1 CHECK (must_change IN (0, 1)),
    created_at        TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at     TEXT
);

-- Task 13: payment history + batches.
-- UNIQUE(match_key) on payment_history is the structural double-pay
-- guard — even concurrent admins cannot cause a case to be paid twice
-- because the second INSERT fails the unique constraint and rolls back
-- the whole transaction.

CREATE TABLE IF NOT EXISTS payment_batches (
    batch_id          INTEGER PRIMARY KEY AUTOINCREMENT,
    billing_month     TEXT    NOT NULL,
    total_records     INTEGER NOT NULL,
    total_amount      REAL    NOT NULL,
    total_fee         REAL    NOT NULL,
    executed_at       TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    executed_by       TEXT    NOT NULL,
    notes             TEXT,
    status            TEXT    NOT NULL DEFAULT 'SUCCESS'
);

CREATE TABLE IF NOT EXISTS payment_history (
    payment_id   INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id     INTEGER NOT NULL REFERENCES payment_batches(batch_id),
    match_key    TEXT    NOT NULL UNIQUE,
    doctor_code  TEXT    NOT NULL,
    doctor_fee   REAL    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_history_batch ON payment_history(batch_id);
CREATE INDEX IF NOT EXISTS idx_payment_batches_billing_month ON payment_batches(billing_month);
"""


def _migrate_user_credentials_for_manager(conn: sqlite3.Connection) -> None:
    """Task 16 migration: expand user_credentials.CHECK to allow 'manager'.

    SQLite doesn't permit ALTER of CHECK constraints, so we recreate the
    table if the existing CREATE TABLE doesn't mention 'manager'.
    Idempotent: no-op on fresh installs (table doesn't exist yet) and
    on already-migrated DBs.
    """
    row = conn.execute(
        "SELECT sql FROM sqlite_master WHERE type='table' AND name='user_credentials'"
    ).fetchone()
    if row is None:
        return
    existing_sql = row[0] or ""
    if "'manager'" in existing_sql:
        return  # already migrated
    conn.executescript(
        """
        CREATE TABLE _user_credentials_new (
            identifier        TEXT    PRIMARY KEY,
            role              TEXT    NOT NULL CHECK (role IN ('doctor', 'manager', 'admin')),
            password_hash     TEXT    NOT NULL,
            must_change       INTEGER NOT NULL DEFAULT 1 CHECK (must_change IN (0, 1)),
            created_at        TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
            last_login_at     TEXT
        );
        INSERT INTO _user_credentials_new
            SELECT identifier, role, password_hash, must_change, created_at, last_login_at
            FROM user_credentials;
        DROP TABLE user_credentials;
        ALTER TABLE _user_credentials_new RENAME TO user_credentials;
        """
    )


def init_app_db() -> None:
    """Create the data directory, run migrations, apply schema. Idempotent."""
    APP_DB_DIR.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(APP_DB_PATH) as conn:
        _migrate_user_credentials_for_manager(conn)
        conn.executescript(SCHEMA_SQL)
        conn.commit()


@contextmanager
def app_db_connection() -> Iterator[sqlite3.Connection]:
    """Connection context with Row factory and commit/rollback semantics.

    Commits on clean exit, rolls back on any exception. Caller can still
    raise to abort a multi-statement transaction.
    """
    conn = sqlite3.connect(APP_DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
