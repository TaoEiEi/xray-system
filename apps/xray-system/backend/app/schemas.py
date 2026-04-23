"""Pydantic response models.

Shape matches the Phase 1 frontend's `CASES` mock in
`apps/xray-system/frontend/src/mocks/cases.js` so the frontend can swap
mock → real API with zero component changes.

Payment-related fields (is_paid, paid_date, billing_month) are omitted
in Task 10 — they require the App DB payment history table that Task 12
will introduce. Finance screens will not function end-to-end until Task
12 lands.
"""

from __future__ import annotations

from datetime import date, time
from typing import Literal, Optional

from pydantic import BaseModel


SlaStatus = Literal["On Track", "Warning", "Overdue", "Completed"]
UnmatchedSource = Literal["MOR only", "PCC only"]


class Case(BaseModel):
    hn: Optional[str] = None
    patient_name: Optional[str] = None
    doctor_xray_code: Optional[str] = None
    doctor_name: Optional[str] = None
    registed_date: Optional[date] = None
    registed_time: Optional[time] = None
    pricing_code: Optional[str] = None
    pricing_name: Optional[str] = None
    price: Optional[float] = None
    doctor_fee_20: Optional[float] = None
    verify_date: Optional[date] = None
    sla_status: Optional[SlaStatus] = None
    aging_days: Optional[int] = None
    must_verify_by_date: Optional[date] = None
    unmatched_source: Optional[UnmatchedSource] = None
    match_key: Optional[str] = None


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    mor: Literal["reachable", "unreachable"]
    pcc: Literal["reachable", "unreachable"]
