"""Case-list endpoints for Phase 2 MVP.

All endpoints require a Bearer token (any value). Shape matches the
Phase 1 `CASES` mock so the frontend swaps mock → real without component
changes. Payment-related fields are not populated — see Task 12.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.auth import require_bearer
from app.schemas import Case
from app.services.query import (
    get_merged_cases,
    matched_to_cases,
    mor_only_to_cases,
    pcc_only_to_cases,
)


router = APIRouter(prefix="/api/cases", tags=["cases"])

BearerDep = Annotated[str, Depends(require_bearer)]


def _matched_all() -> list[dict]:
    r = get_merged_cases()
    return matched_to_cases(r["matched"])


def _unmatched_all() -> list[dict]:
    r = get_merged_cases()
    return mor_only_to_cases(r["unmatched_mor_only"]) + pcc_only_to_cases(
        r["unmatched_pcc_only"]
    )


@router.get("/todo", response_model=list[Case])
def cases_todo(_: BearerDep, doctor_code: str = Query(..., min_length=1)) -> list[dict]:
    """Doctor's unverified matched cases."""
    return [
        c
        for c in _matched_all()
        if c.get("doctor_xray_code") == doctor_code and not c.get("verify_date")
    ]


@router.get("/verified", response_model=list[Case])
def cases_verified(_: BearerDep, doctor_code: str = Query(..., min_length=1)) -> list[dict]:
    """Doctor's verified matched cases."""
    return [
        c
        for c in _matched_all()
        if c.get("doctor_xray_code") == doctor_code and c.get("verify_date")
    ]


@router.get("/unmatched", response_model=list[Case])
def cases_unmatched(_: BearerDep, doctor_code: str = Query(..., min_length=1)) -> list[dict]:
    """Doctor's unmatched cases."""
    return [c for c in _unmatched_all() if c.get("doctor_xray_code") == doctor_code]


@router.get("/all", response_model=list[Case])
def cases_all(_: BearerDep) -> list[dict]:
    """All matched cases across all doctors (coordinator view)."""
    return _matched_all()


@router.get("/unmatched/all", response_model=list[Case])
def cases_unmatched_all(_: BearerDep) -> list[dict]:
    """All unmatched cases across all doctors (coordinator view)."""
    return _unmatched_all()
