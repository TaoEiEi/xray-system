"""Payment endpoints — admin-only.

    GET  /api/payment/preview?billing_month=YYYY-MM
    POST /api/payment/execute       body: {billing_month, notes?}
    GET  /api/payment/history
"""

from __future__ import annotations

import sqlite3
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.auth import CurrentManagerDep, CurrentManagerOrAdminDep, CurrentUserDep
from app.db_app import app_db_connection
from app.schemas import Case
from app.services import payment_service


router = APIRouter(prefix="/api/payment", tags=["payment"])


class PerDoctor(BaseModel):
    doctor_code: str
    doctor_name: str
    count: int
    total_fee: float


class PaymentPreviewResponse(BaseModel):
    billing_month: str
    cases: list[Case]
    total_records: int
    total_amount: float
    total_fee: float
    per_doctor: list[PerDoctor]


@router.get("/preview", response_model=PaymentPreviewResponse)
def preview(
    _: CurrentManagerOrAdminDep,
    billing_month: str = Query(..., min_length=7, max_length=7, pattern=r"^\d{4}-\d{2}$"),
) -> PaymentPreviewResponse:
    cases = payment_service.get_unpaid_verified_cases()
    total_records, total_amount, total_fee = payment_service.preview_totals(cases)
    return PaymentPreviewResponse(
        billing_month=billing_month,
        cases=cases,
        total_records=total_records,
        total_amount=total_amount,
        total_fee=total_fee,
        per_doctor=payment_service.per_doctor_breakdown(cases),
    )


class ExecuteRequest(BaseModel):
    billing_month: str = Field(..., pattern=r"^\d{4}-\d{2}$")
    notes: Optional[str] = None
    # Task 17: optional subset to pay. When omitted, backend pays
    # everything in the current unpaid-verified pool (pre-Task-17
    # behavior). When provided, every key must still be eligible —
    # service raises if any have gone stale since the preview.
    match_keys: Optional[list[str]] = None


class BatchRecord(BaseModel):
    batch_id: int
    billing_month: str
    total_records: int
    total_amount: float
    total_fee: float
    executed_at: str
    executed_by: str
    notes: Optional[str] = None
    status: str
    voided_at: Optional[str] = None
    voided_by: Optional[str] = None
    void_reason: Optional[str] = None


@router.post("/execute", response_model=BatchRecord)
def execute(body: ExecuteRequest, manager: CurrentManagerDep) -> BatchRecord:
    """Execute a payment batch. Manager-only (admin gets 403) — keeps
    user-management authority separated from payroll execution.

    Task 17: accepts optional match_keys to execute a partial batch.
    """
    try:
        batch = payment_service.execute_batch(
            billing_month=body.billing_month,
            executed_by=manager.identifier,
            notes=body.notes,
            only_match_keys=body.match_keys,
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except sqlite3.IntegrityError as e:
        # UNIQUE(match_key) raced — some case got paid between preview
        # and execute. Nothing was written because the whole txn rolled
        # back. The admin should re-preview to see the updated list.
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "มีรายการถูกจ่ายไปแล้วก่อนหน้า — โปรดดูรายการรอจ่ายใหม่และลองใหม่อีกครั้ง "
                f"(SQL: {e})"
            ),
        )
    return BatchRecord(**batch)


@router.get("/history", response_model=list[BatchRecord])
def history(_: CurrentManagerOrAdminDep) -> list[BatchRecord]:
    return [BatchRecord(**b) for b in payment_service.list_batches()]


class VoidBatchRequest(BaseModel):
    reason: str = Field(..., min_length=5)


@router.post("/batches/{batch_id}/void", response_model=BatchRecord)
def void_batch(
    batch_id: int,
    body: VoidBatchRequest,
    manager: CurrentManagerDep,
) -> BatchRecord:
    """Soft-void a SUCCESS batch with a mandatory reason.

    Match_keys from the voided batch return to the unpaid pool and can
    be included in a future batch. The batch row stays in history with
    status='VOIDED' + void metadata so the audit trail is preserved.
    Manager-only (same authority as execute).
    """
    try:
        batch = payment_service.void_batch(
            batch_id=batch_id,
            voided_by=manager.identifier,
            reason=body.reason,
        )
    except ValueError as e:
        msg = str(e)
        code = (
            status.HTTP_404_NOT_FOUND
            if "does not exist" in msg
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=code, detail=msg)
    return BatchRecord(**batch)


@router.get("/months", response_model=list[str])
def list_billing_months(user: CurrentUserDep) -> list[str]:
    """Distinct billing_months with at least one executed batch.

    Doctors see only months where THEY have been paid (their own
    self-audit scope). Managers and admins see all months.
    Newest first.
    """
    with app_db_connection() as conn:
        if user.role == "doctor":
            cur = conn.execute(
                """
                SELECT DISTINCT pb.billing_month
                FROM payment_batches pb
                JOIN payment_history ph ON ph.batch_id = pb.batch_id
                WHERE ph.doctor_code = ?
                ORDER BY pb.billing_month DESC
                """,
                (user.doctor_xray_code,),
            )
        else:
            cur = conn.execute(
                "SELECT DISTINCT billing_month FROM payment_batches "
                "ORDER BY billing_month DESC"
            )
        return [row["billing_month"] for row in cur.fetchall()]
