"""Case-list endpoints for Phase 2 MVP.

Task 12 update: auth dependency switched from Task 10's mock bearer
to real JWT via `require_user`. Doctors can only query their own
`doctor_code`; admins may query any.

Shape matches the Phase 1 `CASES` mock so the frontend swaps mock →
real without component changes. Payment-related fields are not
populated — see Task 13.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, status

from app.auth import CurrentUserDep
from app.schemas import Case
from app.services.query import (
    get_merged_cases,
    matched_to_cases,
    mor_only_to_cases,
    pcc_only_to_cases,
)


router = APIRouter(prefix="/api/cases", tags=["cases"])


def _matched_all() -> list[dict]:
    r = get_merged_cases()
    return matched_to_cases(r["matched"])


def _unmatched_all() -> list[dict]:
    r = get_merged_cases()
    return mor_only_to_cases(r["unmatched_mor_only"]) + pcc_only_to_cases(
        r["unmatched_pcc_only"]
    )


def _enforce_doctor_scope(user: CurrentUserDep, requested_code: str) -> None:
    """Doctors may only query their own code. Admins may query any."""
    if user.role == "doctor" and user.identifier != requested_code:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctors may only access their own cases",
        )


@router.get("/todo", response_model=list[Case])
def cases_todo(
    user: CurrentUserDep, doctor_code: str = Query(..., min_length=1)
) -> list[dict]:
    _enforce_doctor_scope(user, doctor_code)
    return [
        c
        for c in _matched_all()
        if c.get("doctor_xray_code") == doctor_code and not c.get("verify_date")
    ]


@router.get("/verified", response_model=list[Case])
def cases_verified(
    user: CurrentUserDep, doctor_code: str = Query(..., min_length=1)
) -> list[dict]:
    _enforce_doctor_scope(user, doctor_code)
    return [
        c
        for c in _matched_all()
        if c.get("doctor_xray_code") == doctor_code and c.get("verify_date")
    ]


@router.get("/unmatched", response_model=list[Case])
def cases_unmatched(
    user: CurrentUserDep, doctor_code: str = Query(..., min_length=1)
) -> list[dict]:
    _enforce_doctor_scope(user, doctor_code)
    return [c for c in _unmatched_all() if c.get("doctor_xray_code") == doctor_code]


@router.get("/all", response_model=list[Case])
def cases_all(_: CurrentUserDep) -> list[dict]:
    """All matched cases across all doctors (coordinator view)."""
    return _matched_all()


@router.get("/unmatched/all", response_model=list[Case])
def cases_unmatched_all(_: CurrentUserDep) -> list[dict]:
    """All unmatched cases across all doctors (coordinator view)."""
    return _unmatched_all()
