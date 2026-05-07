"""Synthetic fixtures used when APP_MODE=dev.

Shapes match what the real MOR+PCC merge produces, so the service +
router layers don't branch on mode — they call `get_merged_cases()` and
receive DataFrames either way. Only the query fetch is swapped.

Dates are anchored to `date.today()` so SLA buckets stay fresh relative
to whenever the dev server runs. Deterministic day-over-day for a given
date; varies across days.

150+ matched cases across 6 synthetic doctors; small pool of unmatched
cases. Plenty to exercise payment preview, history, and role-filtered
doctor views.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time, timedelta

import pandas as pd


# Fake-but-realistic clinic roster — 6 doctors across Thai + Latin names
@dataclass(frozen=True)
class DevDoctor:
    code: str
    name: str


DEV_DOCTORS: list[DevDoctor] = [
    DevDoctor("5376305732", "ทพ. สมชาย วงศ์วัฒนา"),
    DevDoctor("0000121107", "ทพญ. นภาพร อินทร์สุข"),
    DevDoctor("0000121108", "ทพ. วิจิตรศักดิ์ โชลิตกุล"),
    DevDoctor("0000111106", "ทพญ. สุนทรา พันธ์มีเกียรติ"),
    DevDoctor("0008001073", "Dr. James Anderson"),
    DevDoctor("0000610215", "ทพ. พลกฤษณ์ ศิลป์พิทักษ์สกุล"),
]


# Pricing catalog lifted from real data shape we saw on 2026-04-22
PRICING = [
    ("00210", "การถ่ายภาพรังสี Periapical No.2", 200.0),
    ("00220", "การถ่ายภาพรังสี Periapical (ต่อเนื่อง)", 200.0),
    ("00240", "การถ่ายภาพรังสี Periapical No.4", 200.0),
    ("00270", "การถ่ายภาพรังสี Bitewing", 200.0),
    ("00271", "การถ่ายภาพรังสี Bitewing (ต่อเนื่อง)", 200.0),
    ("00321", "การถ่ายภาพรังสีเทคนิคพาโนรามิก 10x12", 800.0),
    ("00330", "การถ่ายภาพรังสีเทคนิคพาโนรามิก (Panoramic)", 500.0),
    ("00340", "การถ่ายภาพรังสี Lateral Ceph 8x10", 800.0),
    ("00349", "การถ่ายภาพรังสีคอมพิวเตอร์ทางทันตกรรม 3 มิติ", 5000.0),
]


# Patient name pool — Thai + Latin mix, 70/30 roughly
PATIENT_NAMES = [
    "สมพงษ์ ใจดี", "นภาพร เพชรรัตน์", "วิชัย ศรีสุข", "Mrs. Sarah Johnson",
    "ธนา รักไทย", "มาลี รักดี", "Mr. David Lee", "ปนัดดา จันทร์เพ็ญ",
    "อนุชา พรหมมา", "Ms. Emma Wilson", "สุดา ทองคำ", "สมจิต ดำรงค์",
    "ประเสริฐ บุญมา", "Mr. Michael Brown", "ณัฐพร แสงทอง", "กิตติ มะลิวัลย์",
    "วิรัช สุขใจ", "Ms. Olivia Davis", "ปิยะดา รุ่งเรือง", "ภูวดล จันทร์ส่อง",
    "อัจฉรา เพชรงาม", "สุรชัย พิทักษ์", "รัตนา ใจงาม", "Mr. William Taylor",
    "อภิชาติ คงดี", "วรรณิดา รัตนพร", "Ms. Sophie Anderson", "เฉลิม พรรุ่งโรจน์",
    "วาสนา จันทร์อินทร์", "ธีรพงศ์ บุญมี", "Mr. Thomas Martin",
    "ปริณดา สุขสม", "ชัยวัฒน์ พิมพ์ทอง", "ยุพา รักดี", "ทศพล จิตเจริญ",
    "สุภาพร แก้วใส", "Ms. Charlotte Garcia", "Mr. Daniel Kim",
    "วันชัย พงษ์ศิริ", "Ms. Isabella Rossi", "Mr. John Smith",
    "Dr. Maria Santos", "Mr. Kento Tanaka",
]


# Seeded RNG — deterministic for a given today so fixtures don't jump
# between requests within the same day.
def _rng(today: date) -> "random.Random":
    import random

    return random.Random(int(today.strftime("%Y%m%d")))


def _hn_for(idx: int) -> str:
    return f"{40_000_000 + (idx * 7919) % 10_000_000}"


def _time_for(idx: int) -> time:
    hour = 8 + (idx * 17) % 9  # 08..16
    minute = (idx * 31) % 60
    second = (idx * 47) % 60
    return time(hour=hour, minute=minute, second=second)


def _match_key(rd: date, code: str, hn: str, pricing_code: str) -> str:
    return f"{rd.isoformat()}_{code}_{hn}_{pricing_code}"


def _matched_case(
    idx: int,
    today: date,
    register_offset: int,
    verify_offset: int | None,
    doctor: DevDoctor,
    pricing_code: str,
    pricing_name: str,
    price: float,
    patient_name: str,
) -> dict:
    registed_date = today - timedelta(days=register_offset)
    registed_time = _time_for(idx)
    hn = _hn_for(idx)
    verify_date = (
        today - timedelta(days=register_offset - verify_offset)
        if verify_offset is not None
        else None
    )

    aging = (today - registed_date).days
    if verify_date is not None:
        sla = "Completed"
    elif aging > 7:
        sla = "Overdue"
    elif aging >= 5:
        sla = "Warning"
    else:
        sla = "On Track"

    return {
        "hn": hn,
        "patient_name": patient_name,
        "doctor_xray_code": doctor.code,
        "doctor_name": doctor.name,
        "registed_date": registed_date,
        "registed_time": registed_time,
        "pricing_code": pricing_code,
        "pricing_name": pricing_name,
        "price": price,
        "doctor_fee_20": round(price * 0.20, 2),
        "verify_date": verify_date,
        "sla_status": sla,
        "aging_days": aging,
        "must_verify_by_date": registed_date + timedelta(days=7),
        "unmatched_source": None,
        "match_key": _match_key(registed_date, doctor.code, hn, pricing_code),
        "request_id": f"XR{60000 + idx:06d}",
        "requested_status": "V" if verify_date is not None else "S",
    }


def _build_fixtures(today: date) -> dict:
    rng = _rng(today)
    cases: list[dict] = []

    # Distribute ~150 cases over the last 60 days, across 6 doctors
    for i in range(150):
        doctor = rng.choice(DEV_DOCTORS)
        pricing_code, pricing_name, price = rng.choice(PRICING)
        patient_name = rng.choice(PATIENT_NAMES)

        # Register 0..59 days ago
        register_offset = rng.randint(0, 59)

        # Verify probability varies: more recent = less likely verified
        verified_prob = 0.8 if register_offset > 14 else 0.35
        if rng.random() < verified_prob:
            # Verify 1..min(register_offset, 14) days after registration
            max_verify_lag = min(register_offset, 14)
            verify_offset = rng.randint(1, max(max_verify_lag, 1))
        else:
            verify_offset = None

        cases.append(
            _matched_case(
                idx=i,
                today=today,
                register_offset=register_offset,
                verify_offset=verify_offset,
                doctor=doctor,
                pricing_code=pricing_code,
                pricing_name=pricing_name,
                price=price,
                patient_name=patient_name,
            )
        )

    # A few unmatched — 2 MOR-only, 1 PCC-only
    mor_only: list[dict] = []
    pcc_only: list[dict] = []

    for j in range(2):
        doctor = rng.choice(DEV_DOCTORS)
        pricing_code, pricing_name, price = rng.choice(PRICING)
        patient_name = rng.choice(PATIENT_NAMES)
        register_offset = rng.randint(1, 30)
        registed_date = today - timedelta(days=register_offset)
        hn = _hn_for(900 + j)
        mor_only.append(
            {
                "hn": hn,
                "patient_name": patient_name,
                "doctor_xray_code": doctor.code,
                "doctor_name": doctor.name,
                "registed_date": registed_date,
                "registed_time": _time_for(900 + j),
                "pricing_code": pricing_code,
                "pricing_name": pricing_name,
                "price": price,
                "doctor_fee_20": round(price * 0.20, 2),
                "match_key": _match_key(registed_date, doctor.code, hn, pricing_code),
                "requested_status": None,  # sentinel for merge-based detection
            }
        )

    for j in range(1):
        doctor = rng.choice(DEV_DOCTORS)
        pricing_code, _pricing_name, _price = rng.choice(PRICING)
        register_offset = rng.randint(1, 30)
        registed_date = today - timedelta(days=register_offset)
        hn = _hn_for(950 + j)
        verify_date = today - timedelta(days=rng.randint(1, max(register_offset, 1)))
        aging = (today - registed_date).days
        pcc_only.append(
            {
                "hn": hn,
                "doctor_xray_code": doctor.code,
                "registed_date": registed_date,
                "registed_time": _time_for(950 + j),
                "pricing_code": pricing_code,
                "verify_date": verify_date,
                "sla_status": "Completed",
                "aging_days": aging,
                "must_verify_by_date": registed_date + timedelta(days=7),
                "match_key": _match_key(registed_date, doctor.code, hn, pricing_code),
                "request_id": f"XR{70000 + j:06d}",
                "row_num": 1,
            }
        )

    return {
        "matched": pd.DataFrame(cases),
        "unmatched_mor_only": pd.DataFrame(mor_only),
        "unmatched_pcc_only": pd.DataFrame(pcc_only),
    }


def get_merged_cases_dev(start_date: date | None = None) -> dict:
    """Same shape as services.query.get_merged_cases (prod path)."""
    today = date.today()
    data = _build_fixtures(today)
    if start_date is None:
        return data
    matched_df = data["matched"]
    return {
        "matched": matched_df[matched_df["registed_date"] >= start_date].copy(),
        "unmatched_mor_only": data["unmatched_mor_only"],
        "unmatched_pcc_only": data["unmatched_pcc_only"],
    }


def list_doctors_dev() -> list[tuple[str, str]]:
    """(code, name) pairs for the dev doctor roster.

    Used by /api/doctors to populate the login dropdown without a MOR
    round-trip.
    """
    return [(d.code, d.name) for d in DEV_DOCTORS]
