"""Manual-resolve endpoints for MOR-only unmatched cases.

Doctors may resolve their own cases (scope enforced via match_key parsing).
Managers may resolve any case. Admins are excluded by design — payroll
authority is separate from system-maintenance authority.

match_key format: YYYY-MM-DD_doctorcode_hn_pricingcode
Doctor code is always the second underscore-delimited segment. This avoids
a round-trip to MOR/PCC for scope checking on every request.

Resolve requires a PCC-validated request_id (xrequested_no). In dev mode
the PCC check is skipped since no MSSQL is available.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.auth import CurrentDoctorOrManagerDep
from app.config import settings
from app.db_app import app_db_connection


router = APIRouter(prefix="/api/cases/unmatched", tags=["resolve"])


class ResolveRequest(BaseModel):
    request_id: str = Field(..., min_length=1)
    note: str | None = None


def _doctor_code_from_match_key(match_key: str) -> str | None:
    """Extract doctor_xray_code from match_key without hitting MOR/PCC."""
    parts = match_key.split("_")
    return parts[1] if len(parts) >= 2 else None


def _get_resolved(match_key: str) -> dict | None:
    with app_db_connection() as conn:
        row = conn.execute(
            "SELECT * FROM resolved_cases WHERE match_key = ?", (match_key,)
        ).fetchone()
        return dict(row) if row else None


def _validate_in_pcc(request_id: str, expected_doctor_code: str | None) -> None:
    """Query PCC to confirm request_id exists and belongs to the expected doctor.

    Raises HTTP 400 if not found or doctor mismatch.
    Skipped entirely in dev mode (no MSSQL available).
    """
    if settings.app_mode == "dev":
        return

    from app.db import connect_pcc  # lazy — only in prod mode

    query = """
    SELECT do.c_doctor
    FROM xregist1 xre
    LEFT JOIN doctor do ON xre.s_doctor_xray = do.s_doctor
    WHERE xre.xrequested_no = ?
    """
    try:
        with connect_pcc() as cxn:
            row = cxn.cursor().execute(query, (request_id,)).fetchone()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"ไม่สามารถเชื่อมต่อ PCC เพื่อตรวจสอบได้: {exc}",
        )

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ไม่พบ Request ID นี้ใน PCC กรุณาตรวจสอบอีกครั้ง",
        )

    pcc_doctor_code = row[0]
    if expected_doctor_code and pcc_doctor_code != expected_doctor_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Request ID นี้ไม่ตรงกับรหัสแพทย์ของเคส",
        )


@router.post("/{match_key}/resolve", status_code=status.HTTP_200_OK)
def resolve_case(
    match_key: str, body: ResolveRequest, user: CurrentDoctorOrManagerDep
) -> dict:
    doctor_code = _doctor_code_from_match_key(match_key)

    if user.role == "doctor":
        if not doctor_code or doctor_code != user.doctor_xray_code:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Doctors may only resolve their own cases",
            )

    if _get_resolved(match_key):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Case is already resolved",
        )

    _validate_in_pcc(body.request_id, doctor_code)

    with app_db_connection() as conn:
        conn.execute(
            "INSERT INTO resolved_cases "
            "(match_key, resolved_by, doctor_xray_code, request_id, note) "
            "VALUES (?, ?, ?, ?, ?)",
            (match_key, user.identifier, doctor_code, body.request_id, body.note or None),
        )
    return {"ok": True, "match_key": match_key}


@router.delete("/{match_key}/resolve", status_code=status.HTTP_200_OK)
def unresolve_case(match_key: str, user: CurrentDoctorOrManagerDep) -> dict:
    resolved = _get_resolved(match_key)
    if not resolved:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resolved case not found",
        )

    if user.role == "doctor":
        if resolved.get("doctor_xray_code") != user.doctor_xray_code:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Doctors may only un-resolve their own cases",
            )

    with app_db_connection() as conn:
        conn.execute("DELETE FROM resolved_cases WHERE match_key = ?", (match_key,))
    return {"ok": True, "match_key": match_key}
