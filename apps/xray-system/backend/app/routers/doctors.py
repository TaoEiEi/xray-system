"""GET /api/doctors — list of active clinic doctors.

Unauthenticated: the login page needs this to populate the dropdown
before the user has a token. The response only carries doctor_code +
display name + whether they have a password set (UI hint, not
authoritative).

When APP_MODE=dev, pulls the roster from dev_fixtures instead of MOR.
"""

from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel

from app.config import settings
from app.db_app import app_db_connection
from app.dev_fixtures import list_doctors_dev


router = APIRouter(prefix="/api/doctors", tags=["doctors"])


class DoctorInfo(BaseModel):
    doctor_code: str
    doctor_name: str
    has_password_set: bool


@router.get("", response_model=list[DoctorInfo])
def list_doctors(include_unonboarded: bool = False) -> list[DoctorInfo]:
    """List doctors for the login dropdown.

    By default returns only doctors who have been onboarded (have a
    password set in the App DB). The clinic's `core_doctor` table
    contains the whole hospital's roster (thousands of rows), not just
    the ~10 CUSDC dental doctors, so unfiltered is not useful UX.

    `include_unonboarded=true` returns everyone — used by Task 14's
    admin UI when creating new accounts.
    """
    # Credentialed doctors from App DB
    with app_db_connection() as conn:
        cur = conn.execute(
            "SELECT identifier FROM user_credentials WHERE role = 'doctor'"
        )
        credentialed = {row["identifier"] for row in cur.fetchall()}

    # If the caller wants only onboarded doctors and there are none yet,
    # return early — no need to hit MOR for a name lookup we'll discard.
    if not include_unonboarded and not credentialed:
        return []

    # Roster source depends on mode
    seen: dict[str, str] = {}
    if settings.app_mode == "dev":
        for code, name in list_doctors_dev():
            seen[code] = name
    else:
        from app.db import connect_mor  # lazy — only in prod

        with connect_mor() as cxn:
            cur = cxn.cursor()
            cur.execute(
                "SELECT code, first_name, last_name "
                "FROM core_doctor "
                "WHERE code IS NOT NULL AND LTRIM(RTRIM(code)) <> '' "
                "ORDER BY first_name, last_name"
            )
            for code, first_name, last_name in cur.fetchall():
                code = (code or "").strip()
                name = f"{(first_name or '').strip()} {(last_name or '').strip()}".strip()
                if code and code not in seen:
                    seen[code] = name or code

    # Decide which codes to include
    if include_unonboarded:
        keep = set(seen.keys())
    else:
        keep = credentialed & set(seen.keys())
        # Include credentialed codes even if they aren't in core_doctor
        # (e.g., test fixtures) — fall back to the code as display name.
        for c in credentialed - keep:
            seen.setdefault(c, c)
            keep.add(c)

    return [
        DoctorInfo(
            doctor_code=code,
            doctor_name=seen.get(code, code),
            has_password_set=code in credentialed,
        )
        for code in sorted(keep, key=lambda c: seen.get(c, c))
    ]
