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
    display_name      TEXT,
    doctor_xray_code  TEXT,
    is_active         INTEGER NOT NULL DEFAULT 1,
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
    status            TEXT    NOT NULL DEFAULT 'SUCCESS',
    voided_at         TEXT,
    voided_by         TEXT,
    void_reason       TEXT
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

-- Manual resolve: MOR-only unmatched cases confirmed by doctor/manager.
-- doctor_xray_code stored for scope-checking on un-resolve without
-- re-querying MOR. match_key is the same composite key used everywhere.
CREATE TABLE IF NOT EXISTS resolved_cases (
    match_key         TEXT    PRIMARY KEY,
    resolved_at       TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_by       TEXT    NOT NULL,
    doctor_xray_code  TEXT,
    request_id        TEXT,
    note              TEXT
);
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


def _migrate_user_credentials_add_display_name(conn: sqlite3.Connection) -> None:
    """Add display_name + doctor_xray_code columns to user_credentials. Idempotent."""
    row = conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='user_credentials'"
    ).fetchone()
    if row is None:
        return
    cols = {r[1] for r in conn.execute("PRAGMA table_info(user_credentials)").fetchall()}
    stmts = []
    if "display_name" not in cols:
        stmts.append("ALTER TABLE user_credentials ADD COLUMN display_name TEXT;")
    if "doctor_xray_code" not in cols:
        stmts.append("ALTER TABLE user_credentials ADD COLUMN doctor_xray_code TEXT;")
    if "is_active" not in cols:
        stmts.append(
            "ALTER TABLE user_credentials ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;"
        )
    if stmts:
        conn.executescript("\n".join(stmts))


def _migrate_resolved_cases_add_request_id(conn: sqlite3.Connection) -> None:
    """Add request_id column to resolved_cases. Idempotent; no-op on fresh installs."""
    row = conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='resolved_cases'"
    ).fetchone()
    if row is None:
        return  # table not yet created; SCHEMA_SQL will include the column
    cols = {r[1] for r in conn.execute("PRAGMA table_info(resolved_cases)").fetchall()}
    if "request_id" not in cols:
        conn.execute("ALTER TABLE resolved_cases ADD COLUMN request_id TEXT;")


def _migrate_payment_batches_add_void_columns(conn: sqlite3.Connection) -> None:
    """Task 17 migration: add voided_at / voided_by / void_reason columns
    to payment_batches for the batch-void feature. SQLite's ALTER TABLE
    can add nullable columns in-place. Idempotent: skips when columns
    exist or table doesn't exist yet (fresh install picks them up from
    SCHEMA_SQL).
    """
    row = conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='payment_batches'"
    ).fetchone()
    if row is None:
        return
    cols = {r[1] for r in conn.execute("PRAGMA table_info(payment_batches)").fetchall()}
    if "voided_at" in cols:
        return
    conn.executescript(
        """
        ALTER TABLE payment_batches ADD COLUMN voided_at TEXT;
        ALTER TABLE payment_batches ADD COLUMN voided_by TEXT;
        ALTER TABLE payment_batches ADD COLUMN void_reason TEXT;
        """
    )


def init_app_db() -> None:
    """Create the data directory, run migrations, apply schema. Idempotent."""
    APP_DB_DIR.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(APP_DB_PATH) as conn:
        _migrate_user_credentials_for_manager(conn)
        _migrate_user_credentials_add_display_name(conn)
        _migrate_payment_batches_add_void_columns(conn)
        _migrate_resolved_cases_add_request_id(conn)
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
