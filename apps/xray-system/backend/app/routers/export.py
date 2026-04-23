"""CSV export endpoints — manager/admin only.

All responses include a UTF-8 BOM so Excel detects encoding correctly
and Thai characters render without mojibake. Content-Disposition sends
a date-stamped filename so consecutive downloads don't overwrite.

    GET /api/export/cases.csv?kind=all|unmatched_all
    GET /api/export/payment-preview.csv?billing_month=YYYY-MM
    GET /api/export/payment-history.csv
"""

from __future__ import annotations

import csv
import io
from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Response, status

from app.auth import CurrentManagerOrAdminDep
from app.db_app import app_db_connection
from app.services import payment_service
from app.services.query import (
    get_merged_cases,
    matched_to_cases,
    mor_only_to_cases,
    pcc_only_to_cases,
)


def _paid_info() -> dict[str, str]:
    with app_db_connection() as conn:
        cur = conn.execute(
            """
            SELECT ph.match_key, pb.billing_month
            FROM payment_history ph
            JOIN payment_batches pb ON ph.batch_id = pb.batch_id
            """
        )
        return {row["match_key"]: row["billing_month"] for row in cur.fetchall()}


router = APIRouter(prefix="/api/export", tags=["export"])


BOM = "﻿"


def _csv_response(
    filename: str,
    headers: list[str],
    rows: list[list],
) -> Response:
    """Build a UTF-8 CSV response with BOM for Excel compatibility."""
    buf = io.StringIO()
    writer = csv.writer(buf, quoting=csv.QUOTE_MINIMAL)
    writer.writerow(headers)
    writer.writerows(rows)
    content = BOM + buf.getvalue()
    return Response(
        content=content.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )


def _date_stamp() -> str:
    return date.today().isoformat()


@router.get("/cases.csv")
def export_cases(
    _: CurrentManagerOrAdminDep,
    kind: Literal["all", "unmatched_all"] = Query("all"),
) -> Response:
    merged = get_merged_cases()
    if kind == "all":
        cases = matched_to_cases(merged["matched"], _paid_info())
        filename_kind = "cases-all"
    else:
        cases = mor_only_to_cases(merged["unmatched_mor_only"]) + pcc_only_to_cases(
            merged["unmatched_pcc_only"]
        )
        filename_kind = "cases-unmatched"

    headers = [
        "match_key",
        "registed_date",
        "registed_time",
        "hn",
        "patient_name",
        "doctor_xray_code",
        "doctor_name",
        "pricing_code",
        "pricing_name",
        "price",
        "doctor_fee_20",
        "verify_date",
        "sla_status",
        "aging_days",
        "must_verify_by_date",
        "unmatched_source",
    ]
    rows = [
        [
            c.get("match_key") or "",
            c.get("registed_date") or "",
            c.get("registed_time") or "",
            c.get("hn") or "",
            c.get("patient_name") or "",
            c.get("doctor_xray_code") or "",
            c.get("doctor_name") or "",
            c.get("pricing_code") or "",
            c.get("pricing_name") or "",
            c.get("price") if c.get("price") is not None else "",
            c.get("doctor_fee_20") if c.get("doctor_fee_20") is not None else "",
            c.get("verify_date") or "",
            c.get("sla_status") or "",
            c.get("aging_days") if c.get("aging_days") is not None else "",
            c.get("must_verify_by_date") or "",
            c.get("unmatched_source") or "",
        ]
        for c in cases
    ]
    return _csv_response(f"{filename_kind}-{_date_stamp()}.csv", headers, rows)


@router.get("/payment-preview.csv")
def export_payment_preview(
    _: CurrentManagerOrAdminDep,
    billing_month: str = Query(..., min_length=7, max_length=7, pattern=r"^\d{4}-\d{2}$"),
) -> Response:
    cases = payment_service.get_unpaid_verified_cases()
    headers = [
        "billing_month",
        "match_key",
        "doctor_xray_code",
        "doctor_name",
        "hn",
        "patient_name",
        "registed_date",
        "verify_date",
        "pricing_code",
        "pricing_name",
        "price",
        "doctor_fee_20",
    ]
    rows = [
        [
            billing_month,
            c.get("match_key") or "",
            c.get("doctor_xray_code") or "",
            c.get("doctor_name") or "",
            c.get("hn") or "",
            c.get("patient_name") or "",
            c.get("registed_date") or "",
            c.get("verify_date") or "",
            c.get("pricing_code") or "",
            c.get("pricing_name") or "",
            c.get("price") if c.get("price") is not None else "",
            c.get("doctor_fee_20") if c.get("doctor_fee_20") is not None else "",
        ]
        for c in cases
    ]
    return _csv_response(
        f"payment-preview-{billing_month}-{_date_stamp()}.csv", headers, rows
    )


@router.get("/payment-history.csv")
def export_payment_history(_: CurrentManagerOrAdminDep) -> Response:
    batches = payment_service.list_batches()
    headers = [
        "batch_id",
        "billing_month",
        "total_records",
        "total_amount",
        "total_fee",
        "executed_at",
        "executed_by",
        "status",
        "notes",
    ]
    rows = [
        [
            b.get("batch_id"),
            b.get("billing_month") or "",
            b.get("total_records") if b.get("total_records") is not None else "",
            b.get("total_amount") if b.get("total_amount") is not None else "",
            b.get("total_fee") if b.get("total_fee") is not None else "",
            b.get("executed_at") or "",
            b.get("executed_by") or "",
            b.get("status") or "",
            b.get("notes") or "",
        ]
        for b in batches
    ]
    return _csv_response(f"payment-history-{_date_stamp()}.csv", headers, rows)
