"""MOR + PCC query execution and positional-merge logic.

Implements the spec in `docs/research/cusdc-xray-spec-v1.md` lines 306–461.
MOR is the master side; PCC is merged via positional row_num within each
match_key group. Unmatched records (MOR-only, PCC-only) are detected and
tagged accordingly.

When APP_MODE=dev, `get_merged_cases` returns synthetic fixtures instead
of hitting MOR/PCC. See `app/dev_fixtures.py`.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import TypedDict

import pandas as pd

from app.config import settings
from app.dev_fixtures import get_merged_cases_dev


MOR_QUERY = """
SELECT
    CAST(i.created AS DATE)                                          AS registed_date,
    CAST(i.created AS TIME(0))                                       AS registed_time,
    do.code                                                          AS doctor_xray_code,
    CONCAT(do.first_name, ' ', do.last_name)                         AS doctor_name,
    pa.hn,
    CONCAT(pa.first_name, ' ', pa.last_name)                         AS patient_name,
    i.pricing_code,
    i.pricing_name,
    i.price,
    (i.price * 0.20)                                                 AS doctor_fee_20,
    LTRIM(RTRIM(CONCAT(
        CAST(i.created AS DATE), '_',
        do.code, '_',
        pa.hn, '_',
        i.pricing_code
    )))                                                              AS match_key
FROM BIL_invoiceitem i
LEFT JOIN core_encounter e         ON e.id = i.encounter_id
INNER JOIN core_miscellaneousorder ms ON i.order_id = ms.id
LEFT JOIN core_doctor do           ON ms.imaging_result_doctor_id = do.id
LEFT JOIN core_patient pa          ON pa.id = e.patient_id
WHERE e.status NOT IN (1, 107)
  AND i.bill_mode_id = 11
  AND i.division_id = 175
  AND i.status NOT IN (3)
  AND ms.imaging_result_doctor_id IS NOT NULL
  AND CAST(i.created AS DATE) >= ?
ORDER BY i.created DESC
"""


PCC_QUERY = """
WITH RawData AS (
    SELECT
        xre.xreq_status                                              AS requested_status,
        CASE
            WHEN ISDATE(CAST((((xre.xreg_date/10000)-543)*10000+(xre.xreg_date%10000)) AS CHAR(8)))=1
            THEN CAST(CAST((((xre.xreg_date/10000)-543)*10000+(xre.xreg_date%10000)) AS CHAR(8)) AS DATE)
            ELSE NULL
        END                                                          AS registed_date,
        CASE
            WHEN ISDATE(STUFF(STUFF(RIGHT('000000'+CAST(xre.xreg_time AS VARCHAR(6)),6),3,0,':'),6,0,':'))=1
            THEN CAST(STUFF(STUFF(RIGHT('000000'+CAST(xre.xreg_time AS VARCHAR(6)),6),3,0,':'),6,0,':') AS TIME(0))
            ELSE NULL
        END                                                          AS registed_time,
        CASE
            WHEN ISDATE(CAST((((x.xverify_date/10000)-543)*10000+(x.xverify_date%10000)) AS CHAR(8)))=1
            THEN CAST(CAST((((x.xverify_date/10000)-543)*10000+(x.xverify_date%10000)) AS CHAR(8)) AS DATE)
            ELSE NULL
        END                                                          AS verify_date,
        do.c_doctor                                                  AS doctor_xray_code,
        xin.c_charge                                                 AS pricing_code,
        xre.xrequested_no                                            AS request_id,
        pa.hn,
        RTRIM(LTRIM(CAST(
            CASE
                WHEN ISDATE(CAST((((xre.xreg_date/10000)-543)*10000+(xre.xreg_date%10000)) AS CHAR(8)))=1
                THEN CAST(CAST((((xre.xreg_date/10000)-543)*10000+(xre.xreg_date%10000)) AS CHAR(8)) AS DATE)
                ELSE NULL
            END
        AS VARCHAR(10))
        + '_' + CAST(do.c_doctor AS VARCHAR(50))
        + '_' + CAST(pa.hn AS VARCHAR(50))
        + '_' + CAST(xin.c_charge AS VARCHAR(50))))                 AS match_key
    FROM xregist1 xre
    LEFT JOIN xregist2 xre2    ON xre.xray_type=xre2.xray_type AND xre.s_xreq=xre2.s_xreq
    INNER JOIN xlocate xl      ON xre.c_xlocate=xl.c_xlocate
    LEFT JOIN xray_info xin    ON xre2.xray_type=xin.xray_type AND xre2.c_xray=xin.c_xray
    LEFT JOIN xresult x        ON xre.xray_type=x.xray_type AND xre.s_xreq=x.s_xreq AND xre.s_hn=x.s_hn
    LEFT JOIN patient_info1 pa ON xre.s_hn=pa.s_hn
    LEFT JOIN doctor do        ON xre.s_doctor_xray=do.s_doctor
    WHERE xre.xreg_date >= ?
      AND xre.xreq_status NOT IN ('C')
      AND pa.seq_digit=0
      AND do.c_doctor IS NOT NULL
)
SELECT *,
    DATEDIFF(day, registed_date, GETDATE())                         AS aging_days,
    DATEADD(day, 7, registed_date)                                  AS must_verify_by_date,
    CASE
        WHEN verify_date IS NOT NULL                                THEN 'Completed'
        WHEN DATEDIFF(day, registed_date, GETDATE()) > 7            THEN 'Overdue'
        WHEN DATEDIFF(day, registed_date, GETDATE()) >= 5           THEN 'Warning'
        ELSE 'On Track'
    END                                                             AS sla_status
FROM RawData
ORDER BY registed_date ASC, registed_time ASC
"""


class MergedResult(TypedDict):
    matched: pd.DataFrame
    unmatched_mor_only: pd.DataFrame
    unmatched_pcc_only: pd.DataFrame


def _be_int(d: date) -> int:
    """Convert CE date to Buddhist-Era int used by PCC (YYYYMMDD)."""
    return (d.year + 543) * 10000 + d.month * 100 + d.day


def _read_mor(start_date: date) -> pd.DataFrame:
    from app.db import connect_mor  # lazy — only in prod mode

    with connect_mor() as cxn:
        return pd.read_sql(MOR_QUERY, cxn, params=[start_date])


def _read_pcc(start_date: date) -> pd.DataFrame:
    from app.db import connect_pcc  # lazy — only in prod mode

    with connect_pcc() as cxn:
        return pd.read_sql(PCC_QUERY, cxn, params=[_be_int(start_date)])


def get_merged_cases(start_date: date | None = None) -> MergedResult:
    """Execute both queries and merge per the spec.

    MOR is the master — matched row count always equals MOR row count.
    Returns three DataFrames: matched (MOR+PCC inner), unmatched_mor_only,
    unmatched_pcc_only. Unmatched-source tags are added to each frame.

    When APP_MODE=dev, bypasses MSSQL and returns synthetic fixtures.
    """
    if start_date is None:
        start_date = date.today() - timedelta(days=settings.cases_default_lookback_days)

    if settings.app_mode == "dev":
        return get_merged_cases_dev(start_date)

    mor_df = _read_mor(start_date)
    pcc_df = _read_pcc(start_date)

    # Sort both by (match_key, registed_time) — same order on both sides,
    # then assign a row_num within each match_key group. Positional join
    # on (match_key, row_num) prevents Cartesian product.
    mor_df = mor_df.sort_values(["match_key", "registed_time"]).copy()
    pcc_df = pcc_df.sort_values(["match_key", "registed_time"]).copy()
    mor_df["row_num"] = mor_df.groupby("match_key").cumcount() + 1
    pcc_df["row_num"] = pcc_df.groupby("match_key").cumcount() + 1

    # LEFT JOIN — MOR is master. Suffixes disambiguate overlapping columns.
    merged = pd.merge(
        mor_df,
        pcc_df,
        on=["match_key", "row_num"],
        how="left",
        suffixes=("_mor", "_pcc"),
    )

    if len(merged) != len(mor_df):
        raise RuntimeError(
            f"Row count mismatch after merge: MOR={len(mor_df)}, merged={len(merged)}"
        )

    # MOR-only — merged rows where PCC fields didn't match (verify_date is
    # PCC-derived and null-on-unmatched is a reliable sentinel).
    unmatched_mor = merged[merged["requested_status"].isna()].copy()
    unmatched_mor["unmatched_source"] = "MOR only"

    # PCC-only — rows in pcc_df whose (match_key, row_num) isn't in mor_df.
    mor_keys = set(zip(mor_df["match_key"], mor_df["row_num"]))
    pcc_keys = set(zip(pcc_df["match_key"], pcc_df["row_num"]))
    pcc_only_keys = pcc_keys - mor_keys
    unmatched_pcc = pcc_df[
        pcc_df.apply(
            lambda r: (r["match_key"], r["row_num"]) in pcc_only_keys, axis=1
        )
    ].copy()
    unmatched_pcc["unmatched_source"] = "PCC only"

    matched = merged[merged["requested_status"].notna()].copy()
    matched["unmatched_source"] = None

    return {
        "matched": matched,
        "unmatched_mor_only": unmatched_mor,
        "unmatched_pcc_only": unmatched_pcc,
    }


def _prefer(row: pd.Series, col: str) -> object:
    """Prefer PCC value if present (for SLA fields PCC derives), else MOR."""
    pcc = row.get(f"{col}_pcc")
    if pcc is not None and not pd.isna(pcc):
        return pcc
    return row.get(f"{col}_mor", row.get(col))


def _na_safe(v: object) -> bool:
    """True if v is pandas-null (NaN, NaT) or None. Avoids TypeError on
    non-scalar inputs like strings that would otherwise raise from pd.isna.
    """
    if v is None:
        return True
    try:
        return bool(pd.isna(v))
    except (TypeError, ValueError):
        return False


def _s(v: object) -> str | None:
    """Coerce to str or None. Handles pandas NaN/NaT and strips whitespace."""
    if _na_safe(v):
        return None
    s = str(v).strip()
    return s or None


def _f(v: object) -> float | None:
    """Coerce to float or None."""
    if _na_safe(v):
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def _i(v: object) -> int | None:
    """Coerce to int or None."""
    if _na_safe(v):
        return None
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


def _date_or_none(v: object) -> object:
    """Return the value as-is if present, else None (handles NaT)."""
    if _na_safe(v):
        return None
    return v


def matched_to_cases(
    df: pd.DataFrame, paid_info: dict[str, str] | set[str] | None = None
) -> list[dict]:
    """Flatten merged matched rows to frontend-shaped case dicts.

    Merge column suffixes (_mor/_pcc) collapse here — PCC side owns SLA,
    verify_date, aging_days, must_verify_by_date; MOR side owns pricing
    and patient fields. Doctor code comes from MOR (authoritative for
    billing). All scalar fields are coerced to frontend-safe types —
    int HN from PCC gets stringified, NaN/NaT become None.

    `paid_info` is either a dict `{match_key: billing_month}` (full info)
    or a set of match_keys (is_paid only, no billing month). When given,
    each case's `is_paid` and `paid_billing_month` are populated.
    """
    if paid_info is None:
        paid_map: dict[str, str] = {}
    elif isinstance(paid_info, set):
        paid_map = {k: "" for k in paid_info}
    else:
        paid_map = paid_info

    out: list[dict] = []
    for _, r in df.iterrows():
        match_key = _s(r.get("match_key"))
        is_paid = bool(match_key) and match_key in paid_map
        out.append(
            {
                "hn": _s(r.get("hn_mor", r.get("hn"))),
                "patient_name": _s(r.get("patient_name")),
                "doctor_xray_code": _s(r.get("doctor_xray_code_mor", r.get("doctor_xray_code"))),
                "doctor_name": _s(r.get("doctor_name")),
                "registed_date": _date_or_none(_prefer(r, "registed_date")),
                "registed_time": _date_or_none(_prefer(r, "registed_time")),
                "pricing_code": _s(r.get("pricing_code_mor", r.get("pricing_code"))),
                "pricing_name": _s(r.get("pricing_name")),
                "price": _f(r.get("price")),
                "doctor_fee_20": _f(r.get("doctor_fee_20")),
                "verify_date": _date_or_none(r.get("verify_date")),
                "sla_status": _s(r.get("sla_status")),
                "aging_days": _i(r.get("aging_days")),
                "must_verify_by_date": _date_or_none(r.get("must_verify_by_date")),
                "unmatched_source": _s(r.get("unmatched_source")),
                "match_key": match_key,
                "request_id": _s(r.get("request_id")),
                "is_paid": is_paid,
                "paid_billing_month": paid_map.get(match_key) or None if is_paid else None,
            }
        )
    return out


def mor_only_to_cases(df: pd.DataFrame) -> list[dict]:
    """Flatten MOR-only rows (unmatched) — no PCC fields."""
    out: list[dict] = []
    for _, r in df.iterrows():
        out.append(
            {
                "hn": _s(r.get("hn_mor", r.get("hn"))),
                "patient_name": _s(r.get("patient_name")),
                "doctor_xray_code": _s(r.get("doctor_xray_code_mor", r.get("doctor_xray_code"))),
                "doctor_name": _s(r.get("doctor_name")),
                "registed_date": _date_or_none(r.get("registed_date_mor", r.get("registed_date"))),
                "registed_time": _date_or_none(r.get("registed_time_mor", r.get("registed_time"))),
                "pricing_code": _s(r.get("pricing_code_mor", r.get("pricing_code"))),
                "pricing_name": _s(r.get("pricing_name")),
                "price": _f(r.get("price")),
                "doctor_fee_20": _f(r.get("doctor_fee_20")),
                "verify_date": None,
                "sla_status": None,
                "aging_days": None,
                "must_verify_by_date": None,
                "unmatched_source": "MOR only",
                "match_key": _s(r.get("match_key")),
                "request_id": None,
            }
        )
    return out


def pcc_only_to_cases(df: pd.DataFrame) -> list[dict]:
    """Flatten PCC-only rows — patient/pricing from PCC; MOR-only fields null.

    PCC's `hn` is an int in the source schema, so it's explicitly
    stringified here to match the Pydantic Case model's Optional[str].
    """
    out: list[dict] = []
    for _, r in df.iterrows():
        out.append(
            {
                "hn": _s(r.get("hn")),
                "patient_name": None,
                "doctor_xray_code": _s(r.get("doctor_xray_code")),
                "doctor_name": None,
                "registed_date": _date_or_none(r.get("registed_date")),
                "registed_time": _date_or_none(r.get("registed_time")),
                "pricing_code": _s(r.get("pricing_code")),
                "pricing_name": None,
                "price": None,
                "doctor_fee_20": None,
                "verify_date": _date_or_none(r.get("verify_date")),
                "sla_status": _s(r.get("sla_status")),
                "aging_days": _i(r.get("aging_days")),
                "must_verify_by_date": _date_or_none(r.get("must_verify_by_date")),
                "unmatched_source": "PCC only",
                "match_key": _s(r.get("match_key")),
                "request_id": _s(r.get("request_id")),
            }
        )
    return out
