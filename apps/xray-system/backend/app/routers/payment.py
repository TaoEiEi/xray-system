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

from app.auth import CurrentAdminDep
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
    _: CurrentAdminDep,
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


@router.post("/execute", response_model=BatchRecord)
def execute(body: ExecuteRequest, admin: CurrentAdminDep) -> BatchRecord:
    try:
        batch = payment_service.execute_batch(
            billing_month=body.billing_month,
            executed_by=admin.identifier,
            notes=body.notes,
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
def history(_: CurrentAdminDep) -> list[BatchRecord]:
    return [BatchRecord(**b) for b in payment_service.list_batches()]
