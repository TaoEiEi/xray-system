"""Payment service — preview + atomic batch execute + history.

Reads unpaid verified cases by running the spec's MOR+PCC merge and
filtering against the App DB's `payment_history` table. Executes a batch
inside a single SQLite transaction so either every case is paid or none
are.

UNIQUE(match_key) on payment_history is the structural double-pay
guard — this module's pre-flight checks are belt-and-suspenders.

Task 14.5: preview also enforces `registed_date >= PAYMENT_CUTOFF_DATE`
so old-system cases (pre-cutoff) never enter our payment flow.
"""

from __future__ import annotations

import sqlite3
from datetime import date
from typing import TypedDict

from app.config import settings
from app.db_app import app_db_connection, init_app_db
from app.services.query import get_merged_cases, matched_to_cases


class Case(TypedDict, total=False):
    match_key: str
    hn: str
    patient_name: str
    doctor_xray_code: str
    doctor_name: str
    registed_date: str
    registed_time: str
    verify_date: str
    pricing_code: str
    pricing_name: str
    price: float
    doctor_fee_20: float
    sla_status: str
    aging_days: int
    must_verify_by_date: str
    unmatched_source: str


def _already_paid_match_keys() -> set[str]:
    with app_db_connection() as conn:
        cur = conn.execute("SELECT match_key FROM payment_history")
        return {row["match_key"] for row in cur.fetchall()}


def _is_on_or_after_cutoff(registed_date: object, cutoff: date) -> bool:
    """Tolerant comparison — registed_date may be date, str, or None."""
    if registed_date is None:
        return False
    if isinstance(registed_date, date):
        return registed_date >= cutoff
    if isinstance(registed_date, str):
        try:
            return date.fromisoformat(registed_date[:10]) >= cutoff
        except ValueError:
            return False
    return False


def get_unpaid_verified_cases() -> list[dict]:
    """Return matched verified cases that have not yet been paid.

    Carry-forward is automatic: any case with a verify_date that is not
    in payment_history appears here regardless of month, as long as it
    was registered on/after PAYMENT_CUTOFF_DATE. Cases registered before
    cutoff were handled by the old system and never enter our preview.
    """
    merged = get_merged_cases()
    matched = matched_to_cases(merged["matched"])
    paid = _already_paid_match_keys()
    cutoff = settings.payment_cutoff_date
    return [
        c
        for c in matched
        if c.get("verify_date")
        and c.get("match_key")
        and c.get("match_key") not in paid
        and c.get("doctor_fee_20") is not None
        and _is_on_or_after_cutoff(c.get("registed_date"), cutoff)
    ]


def per_doctor_breakdown(cases: list[dict]) -> list[dict]:
    """Group cases by doctor_xray_code, returning count + total_fee each."""
    by_code: dict[str, dict] = {}
    for c in cases:
        code = c.get("doctor_xray_code")
        if not code:
            continue
        entry = by_code.setdefault(
            code,
            {
                "doctor_code": code,
                "doctor_name": c.get("doctor_name") or code,
                "count": 0,
                "total_fee": 0.0,
            },
        )
        entry["count"] += 1
        entry["total_fee"] += float(c.get("doctor_fee_20") or 0)
    return sorted(by_code.values(), key=lambda d: d["doctor_name"])


def preview_totals(cases: list[dict]) -> tuple[int, float, float]:
    """Return (total_records, total_amount, total_fee)."""
    total_amount = sum(float(c.get("price") or 0) for c in cases)
    total_fee = sum(float(c.get("doctor_fee_20") or 0) for c in cases)
    return len(cases), total_amount, total_fee


def execute_batch(
    billing_month: str,
    executed_by: str,
    notes: str | None = None,
    only_match_keys: list[str] | None = None,
) -> dict:
    """Atomically write a batch + per-case rows.

    Pre-flight: re-reads unpaid cases, filters out any that have been
    paid since the preview was shown. Raises ValueError with message if
    there's nothing to pay. Any SQLite error (including the UNIQUE
    constraint catching a race) rolls the transaction back cleanly.

    When `only_match_keys` is provided, pay only those cases. Every key
    must be present in the current unpaid-verified pool — otherwise
    raise ValueError with the stale keys listed. Omitted / None means
    "pay everything" (backward-compatible with the pre-Task-17 flow).
    """
    init_app_db()
    cases = get_unpaid_verified_cases()
    if not cases:
        raise ValueError("No unpaid verified cases to process")

    if only_match_keys is not None:
        requested = set(only_match_keys)
        if not requested:
            raise ValueError("Selected match_keys is empty")
        available = {c["match_key"] for c in cases}
        stale = requested - available
        if stale:
            raise ValueError(
                "Some selected cases are no longer eligible (already paid, "
                f"unverified, or outside cutoff): {sorted(stale)[:5]}"
            )
        cases = [c for c in cases if c["match_key"] in requested]

    total_records, total_amount, total_fee = preview_totals(cases)

    with app_db_connection() as conn:
        cur = conn.execute(
            "INSERT INTO payment_batches "
            "(billing_month, total_records, total_amount, total_fee, "
            "executed_by, notes, status) "
            "VALUES (?, ?, ?, ?, ?, ?, 'SUCCESS')",
            (
                billing_month,
                total_records,
                total_amount,
                total_fee,
                executed_by,
                notes,
            ),
        )
        batch_id = cur.lastrowid
        assert batch_id is not None

        # Insert all case payments. If UNIQUE(match_key) fires (race
        # condition / concurrent admin), this raises IntegrityError and
        # the surrounding context manager rolls back the batch row too.
        conn.executemany(
            "INSERT INTO payment_history "
            "(batch_id, match_key, doctor_code, doctor_fee) "
            "VALUES (?, ?, ?, ?)",
            [
                (
                    batch_id,
                    c["match_key"],
                    c.get("doctor_xray_code") or "",
                    float(c.get("doctor_fee_20") or 0),
                )
                for c in cases
            ],
        )

        # Read back the timestamp the batch got assigned
        cur = conn.execute(
            "SELECT batch_id, billing_month, total_records, total_amount, "
            "total_fee, executed_at, executed_by, notes, status, "
            "voided_at, voided_by, void_reason "
            "FROM payment_batches WHERE batch_id = ?",
            (batch_id,),
        )
        row = cur.fetchone()

    return dict(row) if row else {}


def void_batch(batch_id: int, voided_by: str, reason: str) -> dict:
    """Soft-void a SUCCESS batch.

    Transaction: DELETE from payment_history (freeing the match_keys so
    they return to the unpaid pool and can be re-paid in a future
    batch), then UPDATE payment_batches with status='VOIDED' + the void
    metadata. The batch row is kept so the audit trail remains complete.

    Raises ValueError if the batch doesn't exist or is not in SUCCESS
    state (can't void a VOIDED batch).
    """
    init_app_db()
    reason = (reason or "").strip()
    if len(reason) < 5:
        raise ValueError("Reason must be at least 5 characters")

    with app_db_connection() as conn:
        row = conn.execute(
            "SELECT status FROM payment_batches WHERE batch_id = ?",
            (batch_id,),
        ).fetchone()
        if row is None:
            raise ValueError(f"Batch {batch_id} does not exist")
        if row["status"] != "SUCCESS":
            raise ValueError(
                f"Batch {batch_id} is {row['status']}; only SUCCESS batches can be voided"
            )

        conn.execute(
            "DELETE FROM payment_history WHERE batch_id = ?",
            (batch_id,),
        )
        conn.execute(
            "UPDATE payment_batches "
            "SET status = 'VOIDED', voided_at = CURRENT_TIMESTAMP, "
            "    voided_by = ?, void_reason = ? "
            "WHERE batch_id = ?",
            (voided_by, reason, batch_id),
        )

        result = conn.execute(
            "SELECT batch_id, billing_month, total_records, total_amount, "
            "total_fee, executed_at, executed_by, notes, status, "
            "voided_at, voided_by, void_reason "
            "FROM payment_batches WHERE batch_id = ?",
            (batch_id,),
        ).fetchone()

    return dict(result) if result else {}


def list_batches() -> list[dict]:
    """All batches, newest first. Used by /api/payment/history."""
    init_app_db()
    with app_db_connection() as conn:
        cur = conn.execute(
            "SELECT batch_id, billing_month, total_records, total_amount, "
            "total_fee, executed_at, executed_by, notes, status, "
            "voided_at, voided_by, void_reason "
            "FROM payment_batches "
            "ORDER BY executed_at DESC, batch_id DESC"
        )
        return [dict(row) for row in cur.fetchall()]
