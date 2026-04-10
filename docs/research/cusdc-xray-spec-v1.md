CUSDC X-Ray Tracking & Payroll Reconciliation System

## Project Blueprint for Development

**Version:** 1.0 | **Prepared by:** Data Analytics Team | **Date:** April 2026

---

## 🎯 Project Overview

An internal on-premise web application for CUSDC (Chulalongkorn University Special Dental Clinic) that:

- Tracks X-ray reading tasks for ~10 dentists
- Calculates and processes monthly doctor payroll (20% of procedure price)
- Prevents double payment via Payment_History table
- Shows unmatched records between PCC and MOR databases for data quality monitoring

**Tech Stack:** Python (FastAPI) + React.js + MS SQL Server  
**Deployment:** On-premise clinic Windows Server, LAN access only  
**Cost:** ฿0 — all open-source tools

---

## 📁 Project Folder Structure

```
cusdc-xray-system/
│
├── backend/                        # FastAPI Python backend
│   ├── main.py                     # FastAPI app entry point
│   ├── .env                        # DB credentials (NEVER commit to Git)
│   ├── .env.example                # Template showing variable names only
│   ├── requirements.txt            # Python dependencies
│   ├── migrate.py                  # Run once to create Payment_History table
│   │
│   ├── config/
│   │   └── database.py             # DB connection setup (reads from .env)
│   │
│   ├── routers/
│   │   ├── auth.py                 # POST /api/auth/login, /logout
│   │   ├── cases.py                # GET /api/cases/todo, /verified, /unmatched, /summary
│   │   ├── payment.py              # GET /api/payment/preview, POST /api/payment/execute
│   │   └── export.py               # GET /api/export/csv, /api/export/pdf
│   │
│   ├── services/
│   │   ├── data_merge.py           # pandas merge logic (MOR + PCC positional JOIN)
│   │   ├── classify.py             # pricing_code → xray_category mapping
│   │   └── payment_calc.py         # billing month filter, 20% fee calculation
│   │
│   ├── models/
│   │   └── schemas.py              # Pydantic models for API request/response
│   │
│   └── auth/
│       └── jwt_handler.py          # JWT token creation and validation
│
├── frontend/                       # React.js frontend
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx                # React entry point
│       ├── App.jsx                 # Router setup
│       ├── api/
│       │   └── axios.js            # Axios instance with JWT header
│       ├── context/
│       │   └── AuthContext.jsx     # Login state, role, token storage
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── DoctorPage.jsx      # To-Do (A+S), Verified, Unmatched tabs
│       │   ├── CoordinatorPage.jsx # All cases + Unmatched tabs
│       │   └── FinancePage.jsx     # Payroll + All Cases + Unmatched + Batch Payment
│       └── components/
│           ├── Sidebar.jsx
│           ├── CasesTable.jsx      # Reusable table for case lists
│           ├── UnmatchedTable.jsx  # Unmatched records table
│           ├── SLABadge.jsx        # Color-coded SLA status badge
│           ├── StatusBadge.jsx     # A/S/R/V status badge
│           └── PaymentModal.jsx    # Batch payment confirmation dialog
│
└── README.md
```

---

## 🗄️ Database Configuration

### .env File Structure (do NOT put real values in any shared file)

```env
# ── MOR Database (Billing System) ──────────────────────
MSSQL_SERVER=your_mor_server_ip\instance
MSSQL_DATABASE=your_mor_database_name
MSSQL_USERNAME=readonly_user_mor
MSSQL_PASSWORD=your_mor_password
MSSQL_DRIVER=ODBC Driver 17 for SQL Server

# ── PCC Database (Clinical System) ─────────────────────
MSSQL_SERVER_OLD=your_pcc_server_ip\instance
MSSQL_DATABASE_OLD=your_pcc_database_name
MSSQL_USERNAME_OLD=readonly_user_pcc
MSSQL_PASSWORD_OLD=your_pcc_password
MSSQL_DRIVER_OLD=ODBC Driver 17 for SQL Server

# ── Application Database (Read + Write) ─────────────────
MSSQL_SERVER_APP=your_app_server_ip\instance
MSSQL_DATABASE_APP=cusdc_app
MSSQL_USERNAME_APP=app_readwrite_user
MSSQL_PASSWORD_APP=your_app_password

# ── Security ─────────────────────────────────────────────
JWT_SECRET_KEY=generate_a_long_random_string_here
JWT_EXPIRE_HOURS=8
```

### .gitignore (must include)

```
.env
__pycache__/
*.pyc
node_modules/
dist/
```

---

## 🏗️ Step 1 — Backend Setup

### requirements.txt

```
fastapi
uvicorn
pyodbc
sqlalchemy
pandas
python-dotenv
python-jose[cryptography]
passlib[bcrypt]
openpyxl
reportlab
pydantic
```

### Install command

```bash
cd backend
pip install -r requirements.txt
```

---

## 🗃️ Step 2 — Migration Script (Run Once on Deploy)

### migrate.py

```python
"""
Run this script ONCE when deploying to create the Payment_History table.
Command: python migrate.py
"""
from config.database import get_app_engine
from sqlalchemy import text

CREATE_TABLE_SQL = """
IF NOT EXISTS (
    SELECT * FROM sysobjects WHERE name='Payment_History' AND xtype='U'
)
CREATE TABLE Payment_History (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    match_key       VARCHAR(200) NOT NULL UNIQUE,   -- unique constraint prevents double payment
    doctor_name     VARCHAR(200),
    doctor_code     VARCHAR(50),
    pricing_code    VARCHAR(20),
    xray_category   VARCHAR(20),                    -- intra_oral / extra_oral / ct_scan / other
    price           DECIMAL(10,2),
    doctor_fee      DECIMAL(10,2),                  -- price * 0.20
    verify_date     DATE,
    paid_date       DATE,
    billing_month   VARCHAR(7),                     -- format: 2026-03
    paid_by         VARCHAR(100),                   -- finance staff email who executed payment
    created_at      DATETIME DEFAULT GETDATE()
);
"""

def run_migration():
    engine = get_app_engine()
    with engine.connect() as conn:
        conn.execute(text(CREATE_TABLE_SQL))
        conn.commit()
    print("Migration complete — Payment_History table created.")

if __name__ == "__main__":
    run_migration()
```

---

## 🔌 Step 3 — Database Connection

### config/database.py

```python
import os
from dotenv import load_dotenv
from sqlalchemy import create_engine

load_dotenv()

def _build_conn_str(server, database, username, password, driver):
    return (
        f"mssql+pyodbc://{username}:{password}@{server}/{database}"
        f"?driver={driver.replace(' ', '+')}&TrustServerCertificate=yes"
    )

def get_mor_engine():
    return create_engine(_build_conn_str(
        os.getenv("MSSQL_SERVER"),
        os.getenv("MSSQL_DATABASE"),
        os.getenv("MSSQL_USERNAME"),
        os.getenv("MSSQL_PASSWORD"),
        os.getenv("MSSQL_DRIVER"),
    ))

def get_pcc_engine():
    return create_engine(_build_conn_str(
        os.getenv("MSSQL_SERVER_OLD"),
        os.getenv("MSSQL_DATABASE_OLD"),
        os.getenv("MSSQL_USERNAME_OLD"),
        os.getenv("MSSQL_PASSWORD_OLD"),
        os.getenv("MSSQL_DRIVER_OLD"),
    ))

def get_app_engine():
    return create_engine(_build_conn_str(
        os.getenv("MSSQL_SERVER_APP"),
        os.getenv("MSSQL_DATABASE_APP"),
        os.getenv("MSSQL_USERNAME_APP"),
        os.getenv("MSSQL_PASSWORD_APP"),
        os.getenv("MSSQL_DRIVER"),
    ))
```

---

## 🧬 Step 4 — X-Ray Category Classification

### services/classify.py

```python
"""
Classifies pricing_code into xray_category.
Uses exact STRING match — never numeric comparison.
Handles alphanumeric codes like 0220P, 0270P and decimal codes like 347.3
"""

PRICING_CODE_MAP = {
    # ── Intra-oral ──────────────────────────────────────
    "00210": ("intra_oral", "No.2"),
    "00220": ("intra_oral", "No.2"),
    "00240": ("intra_oral", "No.4"),
    "00270": ("intra_oral", "BW"),
    "00271": ("intra_oral", "BW"),
    "0220P": ("intra_oral", "No.1"),
    "0270P": ("intra_oral", "No.1"),
    # ── Extra-oral ──────────────────────────────────────
    "00340": ("extra_oral", "8x10"),
    "00341": ("extra_oral", "8x10"),
    "00342": ("extra_oral", "8x10"),
    "00321": ("extra_oral", "10x12"),
    "00330": ("extra_oral", "10x12"),
    "00343": ("extra_oral", "14x17"),
    "00344": ("extra_oral", "14x17"),
    # ── CT Scan ─────────────────────────────────────────
    "00349": ("ct_scan", "CT"),
    "347.3": ("ct_scan", "CT"),
    "347.4": ("ct_scan", "CT"),
    "00348": ("ct_scan", "CT"),
}

def classify_xray(pricing_code: str) -> tuple:
    """
    Returns (category, sub_type).
    Always strips whitespace before matching.
    """
    code = str(pricing_code).strip()
    return PRICING_CODE_MAP.get(code, ("other", "Other"))
```

---

## 🔗 Step 5 — Data Merge Logic

### services/data_merge.py

```python
"""
Queries PCC and MOR independently, merges using positional JOIN.
MOR is always the master — output row count must equal MOR row count.
"""
import pandas as pd
from config.database import get_mor_engine, get_pcc_engine
from services.classify import classify_xray

MOR_QUERY = """
SELECT
    CAST(i.created AS DATE)                                          AS registed_date,
    CAST(i.created AS TIME(0))                                       AS registed_time,
    do.code                                                          AS doctor_xray_code,
    CONCAT(do.first_name, ' ', do.last_name)                        AS doctor_name,
    pa.hn,
    CONCAT(pa.first_name, ' ', pa.last_name)                        AS patient_name,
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
  AND CAST(i.created AS DATE) >= :start_date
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
    WHERE xre.xreg_date >= :start_date_be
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

def get_merged_data(start_date: str) -> dict:
    """
    Returns dict with keys: matched, unmatched_mor_only, unmatched_pcc_only
    start_date format: 'YYYY-MM-DD'
    """
    mor_engine = get_mor_engine()
    pcc_engine = get_pcc_engine()

    # Convert start_date to Buddhist Era integer for PCC query
    # e.g. 2026-03-01 → 25690301
    from datetime import date
    d = date.fromisoformat(start_date)
    start_date_be = ((d.year + 543) * 10000) + (d.month * 100) + d.day

    mor_df = pd.read_sql(MOR_QUERY, mor_engine, params={"start_date": start_date})
    pcc_df = pd.read_sql(PCC_QUERY, pcc_engine, params={"start_date_be": str(start_date_be)})

    # ── Positional JOIN to prevent Cartesian product ──────────────
    # Sort both sides by (match_key, registed_time) — same order on both systems
    mor_df = mor_df.sort_values(["match_key", "registed_time"]).copy()
    pcc_df = pcc_df.sort_values(["match_key", "registed_time"]).copy()

    # Assign row number within each match_key group
    mor_df["row_num"] = mor_df.groupby("match_key").cumcount() + 1
    pcc_df["row_num"] = pcc_df.groupby("match_key").cumcount() + 1

    # LEFT JOIN: MOR is master — output rows always = MOR rows
    merged = pd.merge(
        mor_df, pcc_df,
        on=["match_key", "row_num"],
        how="left",
        suffixes=("_mor", "_pcc")
    )

    # Validate row count
    assert len(merged) == len(mor_df), (
        f"Row count mismatch after merge: MOR={len(mor_df)}, merged={len(merged)}"
    )

    # ── Add xray_category column ──────────────────────────────────
    merged[["xray_category", "xray_sub_type"]] = merged["pricing_code"].apply(
        lambda code: pd.Series(classify_xray(code))
    )

    # ── Identify unmatched records ────────────────────────────────
    # MOR records with no PCC match (requested_status is null after left join)
    unmatched_mor = merged[merged["requested_status"].isna()].copy()
    unmatched_mor["unmatched_source"] = "MOR only"

    # PCC records with no MOR match
    pcc_keys = set(zip(pcc_df["match_key"], pcc_df["row_num"]))
    mor_keys = set(zip(mor_df["match_key"], mor_df["row_num"]))
    pcc_only_keys = pcc_keys - mor_keys
    unmatched_pcc = pcc_df[
        pcc_df.apply(lambda r: (r["match_key"], r["row_num"]) in pcc_only_keys, axis=1)
    ].copy()
    unmatched_pcc["unmatched_source"] = "PCC only"

    # Matched records only
    matched = merged[merged["requested_status"].notna()].copy()

    return {
        "matched": matched,
        "unmatched_mor_only": unmatched_mor,
        "unmatched_pcc_only": unmatched_pcc,
    }
```

---

## 🔐 Step 6 — Authentication

### auth/jwt_handler.py

```python
import os
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-this-in-production")
ALGORITHM = "HS256"
EXPIRE_HOURS = int(os.getenv("JWT_EXPIRE_HOURS", 8))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_token(data: dict) -> str:
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(hours=EXPIRE_HOURS)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None
```

### Test User Accounts (for development phase only)

```python
# auth/test_users.py
# Replace with database-stored users before production deployment

from auth.jwt_handler import hash_password

TEST_USERS = [
    {
        "email":       "doctor.test@chula.ac.th",
        "password":    hash_password("test1234"),
        "role":        "doctor",
        "name":        "Dr. Test Doctor",
        "doctor_code": "DR_TEST",
    },
    {
        "email":       "coord.test@chula.ac.th",
        "password":    hash_password("test1234"),
        "role":        "coordinator",
        "name":        "Coordinator Test",
        "doctor_code": None,
    },
    {
        "email":       "finance.test@chula.ac.th",
        "password":    hash_password("test1234"),
        "role":        "finance",
        "name":        "Finance Test",
        "doctor_code": None,
    },
]

def get_user_by_email(email: str):
    return next((u for u in TEST_USERS if u["email"] == email), None)
```

---

## 🚀 Step 7 — FastAPI Main App

### main.py

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, cases, payment, export

app = FastAPI(title="CUSDC X-Ray System", version="1.0.0")

# Allow React frontend to call the API (LAN only in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],   # add clinic server IP for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,    prefix="/api/auth")
app.include_router(cases.router,   prefix="/api/cases")
app.include_router(payment.router, prefix="/api/payment")
app.include_router(export.router,  prefix="/api/export")

@app.get("/")
def health_check():
    return {"status": "CUSDC X-Ray System running"}
```

### Run command

```bash
cd backend
uvicorn main:app --reload --port 8000
```

---

## ⚛️ Step 8 — React Frontend Setup

### Create project

```bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install axios react-router-dom
```

### src/api/axios.js

```javascript
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
})

// Attach JWT token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api
```

### src/context/AuthContext.jsx

```jsx
import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })

  const login = (userData, token) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
```

---

## 📡 Step 9 — API Endpoints Reference

| Method | Endpoint | Role | Returns |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Public | JWT token + user info |
| GET | `/api/cases/todo` | All | Status A+S cases (doctor=own only) |
| GET | `/api/cases/verified` | All | Status V cases (doctor=own only) |
| GET | `/api/cases/unmatched` | All | Unmatched records (doctor=own only) |
| GET | `/api/cases/summary` | All | Count by status + SLA |
| GET | `/api/payment/preview?month=2026-03` | Coord, Finance | Unpaid verified records |
| POST | `/api/payment/execute` | Finance only | Atomic batch payment |
| GET | `/api/payment/history` | Coord, Finance | Full audit log |
| GET | `/api/export/csv?month=2026-03` | Finance only | CSV file download |
| GET | `/api/export/pdf?month=2026-03` | Finance only | PDF file download |

---

## 🧪 Step 10 — Test Accounts Summary

Use these accounts during development and UAT testing:

| Role | Email | Password | doctor_code |
| --- | --- | --- | --- |
| Doctor | doctor.test@chula.ac.th | test1234 | DR_TEST |
| Coordinator | coord.test@chula.ac.th | test1234 | —   |
| Finance | finance.test@chula.ac.th | test1234 | —   |

> ⚠️ These are test accounts only. Before production, replace with real accounts stored in the App Database users table with bcrypt-hashed passwords.

---

## 📋 Business Logic Reference

### SLA Rules

- **Base date:** always `xregi_date` (registration date from PCC)
- **On Track:** aging_days ≤ 4
- **Warning:** aging_days 5–7
- **Overdue:** aging_days > 7
- **Completed:** verify_date IS NOT NULL

### Payment Rules

- **Doctor fee:** `price × 0.20`
- **Billing month:** Finance pays in April → covers verify_date in March
- **Double payment prevention:** `match_key UNIQUE` constraint in Payment_History
- **Carry forward:** old unpaid verified records auto-included if not in Payment_History

### Match Key Format

```
{registed_date}_{doctor_code}_{hn}_{pricing_code}
Example: 2026-03-15_DR001_HN123456_00270
```

### X-Ray Categories

| Category | Sub-types | Pricing Codes |
| --- | --- | --- |
| intra_oral | No.2, No.4, BW, No.1 | 00210, 00220, 00240, 00270, 00271, 0220P, 0270P |
| extra_oral | 8x10, 10x12, 14x17 | 00340, 00341, 00342, 00321, 00330, 00343, 00344 |
| ct_scan | CT  | 00349, 347.3, 347.4, 00348 |
| other | —   | Any code not listed above |

---

## 🔮 Future Enhancements (Not in Current Scope)

1. **Email Alerts** — Daily 07:00 AM email to each doctor with their pending/overdue list (smtplib + @chula.ac.th SMTP)
2. **Coordinator Manual Reminder** — Trigger email to a specific doctor from dashboard
3. **Dashboard Analytics** — SLA compliance charts, doctor productivity trends, monthly volume graphs

---

## ⚠️ Important Rules for Developer

1. **Never write to PCC or MOR databases** — read-only connections only
2. **Never hardcode credentials** — always use `.env` file
3. **Always add `.env` to `.gitignore` before first commit**
4. **ODBC Driver 17 must be installed** on any machine running the backend
5. **MOR row count is always master** — assert `len(merged) == len(mor_df)` after every merge
6. **Pricing code matching is always string** — never cast to numeric, strip whitespace first
7. **Batch payment must be atomic** — single SQL transaction: INSERT Payment_History + update status together

---

---

# 🔍 OBSERVABILITY & PAYMENT INTEGRITY

## Added Design Specifications

---

## 📡 Observability System

### Overview

Observability answers three questions when something goes wrong:

- **Is the system alive?** → Health check endpoint
- **What happened and when?** → Structured application logs
- **What caused the problem?** → Error logs with full context

### Logging Strategy

The system uses Python's built-in `logging` module writing to both:

- **Console** (visible during development)
- **Log files** (persistent on the server for troubleshooting)

All logs include: timestamp, severity level, module name, user email, role, and request details.

### backend/config/logger.py

```python
"""
Centralized logging configuration.
Writes to both console and rotating log files.
Log files rotate daily — keeps last 30 days automatically.
"""
import logging
import os
from logging.handlers import TimedRotatingFileHandler

LOG_DIR = "logs"
os.makedirs(LOG_DIR, exist_ok=True)

def get_logger(name: str) -> logging.Logger:
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger  # already configured

    logger.setLevel(logging.DEBUG)
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )

    # Console handler — shows logs in terminal
    console = logging.StreamHandler()
    console.setLevel(logging.INFO)
    console.setFormatter(formatter)

    # File handler — app.log rotates daily, keeps 30 days
    file_handler = TimedRotatingFileHandler(
        filename=os.path.join(LOG_DIR, "app.log"),
        when="midnight",
        backupCount=30,
        encoding="utf-8"
    )
    file_handler.setLevel(logging.DEBUG)
    file_handler.setFormatter(formatter)

    # Separate error-only log file for quick troubleshooting
    error_handler = TimedRotatingFileHandler(
        filename=os.path.join(LOG_DIR, "error.log"),
        when="midnight",
        backupCount=30,
        encoding="utf-8"
    )
    error_handler.setLevel(logging.ERROR)
    error_handler.setFormatter(formatter)

    logger.addHandler(console)
    logger.addHandler(file_handler)
    logger.addHandler(error_handler)
    return logger
```

### Log Files Location on Server

```
backend/
└── logs/
    ├── app.log              # All events (DEBUG and above)
    ├── app.log.2026-04-09   # Yesterday's log (auto-rotated)
    ├── app.log.2026-04-08   # Day before (kept for 30 days)
    ├── error.log            # Errors only — check this first when troubleshooting
    └── payment.log          # Payment events only — separate file for finance audit
```

### Log Levels Used

| Level | When Used | Example |
| --- | --- | --- |
| DEBUG | Detailed internal steps | "PCC query returned 204 rows" |
| INFO | Normal operations | "User doctor.test logged in" |
| WARNING | Unexpected but non-fatal | "Row count mismatch after merge: expected 202, got 204" |
| ERROR | Something failed | "DB connection to MOR failed: timeout" |
| CRITICAL | System cannot continue | "Payment_History table not found — migration not run" |

### Health Check Endpoint

```python
# Add to main.py
import time
from config.database import get_mor_engine, get_pcc_engine, get_app_engine
from config.logger import get_logger

logger = get_logger("health")
START_TIME = time.time()

@app.get("/api/health")
def health_check():
    """
    Returns system health status.
    Check this endpoint to confirm the app is alive.
    Expected response: HTTP 200 with all status = 'ok'
    """
    results = {
        "status": "ok",
        "uptime_seconds": round(time.time() - START_TIME),
        "timestamp": datetime.utcnow().isoformat(),
        "databases": {}
    }

    # Test each DB connection
    for name, engine_fn in [
        ("mor",  get_mor_engine),
        ("pcc",  get_pcc_engine),
        ("app",  get_app_engine),
    ]:
        try:
            with engine_fn().connect() as conn:
                conn.execute(text("SELECT 1"))
            results["databases"][name] = "ok"
        except Exception as e:
            results["databases"][name] = f"error: {str(e)}"
            results["status"] = "degraded"
            logger.error(f"Health check failed for {name} DB: {e}")

    status_code = 200 if results["status"] == "ok" else 503
    logger.info(f"Health check: {results['status']}")
    return JSONResponse(content=results, status_code=status_code)
```

### Example Health Check Response

```json
{
  "status": "ok",
  "uptime_seconds": 86400,
  "timestamp": "2026-04-10T07:00:00",
  "databases": {
    "mor": "ok",
    "pcc": "ok",
    "app": "ok"
  }
}
```

If a database is down:

```json
{
  "status": "degraded",
  "databases": {
    "mor": "error: [08001] Connection timeout",
    "pcc": "ok",
    "app": "ok"
  }
}
```

### Request Logging Middleware

```python
# Add to main.py — logs every API request automatically
import time
from fastapi import Request
from config.logger import get_logger

request_logger = get_logger("requests")

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.time()

    # Get user from token if available
    user_email = "anonymous"
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        from auth.jwt_handler import decode_token
        payload = decode_token(auth.split(" ")[1])
        if payload:
            user_email = payload.get("email", "unknown")

    response = await call_next(request)
    duration_ms = round((time.time() - start) * 1000)

    request_logger.info(
        f"{request.method} {request.url.path} | "
        f"status={response.status_code} | "
        f"user={user_email} | "
        f"duration={duration_ms}ms"
    )
    return response
```

### Example Log Output

```
2026-04-10 07:00:01 | INFO     | requests | GET /api/cases/todo | status=200 | user=doctor.test@chula.ac.th | duration=245ms
2026-04-10 07:00:02 | INFO     | requests | POST /api/auth/login | status=200 | user=anonymous | duration=89ms
2026-04-10 07:15:33 | ERROR    | database | DB connection to MOR failed: [08001] TCP Provider timeout
2026-04-10 07:15:33 | ERROR    | requests | GET /api/cases/todo | status=500 | user=finance.test@chula.ac.th | duration=30001ms
```

### Troubleshooting Guide

When the app is down or behaving unexpectedly:

```
Step 1 — Check if app is running
  Open browser → http://[server-ip]:8000/api/health
  If no response → app process has crashed → restart uvicorn

Step 2 — Check error log first (fastest)
  Open: backend/logs/error.log
  Look for the most recent ERROR or CRITICAL entry
  This tells you exactly what failed

Step 3 — Check app log for context
  Open: backend/logs/app.log
  Search for the timestamp around when the problem started
  Look for WARNING entries before the ERROR

Step 4 — Common problems and fixes
  "Connection timeout" → DB server is down or IP changed → contact IT
  "Login failed for user" → DB password expired → contact IT to reset
  "Table not found" → migration.py was not run → run: python migrate.py
  "ODBC Driver not found" → driver not installed on server → IT installs ODBC Driver 17
  "Port already in use" → another process on port 8000 → kill old process, restart

Step 5 — Check DB connectivity separately
  Run: python -c "from config.database import get_mor_engine; get_mor_engine().connect(); print('MOR OK')"
  Run: python -c "from config.database import get_pcc_engine; get_pcc_engine().connect(); print('PCC OK')"
```

---

## 💰 Payment Integrity System

### Overview

Payment integrity means every payment can be fully reconstructed and audited long after it happens. The system answers: **"Why was this amount paid to this doctor on this date?"** with complete proof.

### Three Layers of Protection

```
Layer 1 — Prevention (before payment executes)
  → Duplicate check via UNIQUE constraint on match_key
  → Preview step forces Finance to review before confirming
  → Role check — only Finance role can execute

Layer 2 — Atomicity (during payment execution)
  → Single SQL transaction: all records saved or none saved
  → If anything fails halfway → automatic rollback → nothing recorded
  → No partial payments possible

Layer 3 — Audit Trail (after payment completes)
  → Payment_History stores snapshot of every record at payment time
  → Payment_Audit_Log stores the batch event itself
  → Separate payment.log file for finance team review
```

### Payment_Audit_Log Table (add to migrate.py)

```python
# Add this to migrate.py alongside Payment_History

CREATE_AUDIT_LOG_SQL = """
IF NOT EXISTS (
    SELECT * FROM sysobjects WHERE name='Payment_Audit_Log' AND xtype='U'
)
CREATE TABLE Payment_Audit_Log (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    batch_id            VARCHAR(50) NOT NULL,        -- unique ID for this payment batch
    billing_month       VARCHAR(7) NOT NULL,          -- e.g. 2026-03
    executed_by         VARCHAR(100) NOT NULL,        -- finance user email
    executed_at         DATETIME NOT NULL,            -- exact timestamp
    total_records       INT NOT NULL,                 -- number of records paid
    total_amount        DECIMAL(12,2) NOT NULL,       -- total price sum
    total_fee           DECIMAL(12,2) NOT NULL,       -- total 20% fee sum
    status              VARCHAR(20) NOT NULL,         -- 'SUCCESS' or 'FAILED'
    error_message       NVARCHAR(MAX) NULL,           -- if FAILED, reason here
    match_keys_snapshot NVARCHAR(MAX) NOT NULL,       -- JSON list of all match_keys paid
    ip_address          VARCHAR(50) NULL,             -- IP of finance user's computer
    created_at          DATETIME DEFAULT GETDATE()
);
"""
```

### Payment Execution Service

### services/payment_service.py

```python
"""
Payment execution with full atomicity and audit trail.
Every payment batch is either 100% committed or 100% rolled back.
No partial payments are possible.
"""
import uuid
import json
from datetime import datetime, date
from sqlalchemy import text
from config.database import get_app_engine
from config.logger import get_logger

payment_logger = get_logger("payment")
# Also write payment events to dedicated file
import logging
from logging.handlers import TimedRotatingFileHandler
import os

_pay_file = logging.FileHandler(
    filename=os.path.join("logs", "payment.log"),
    encoding="utf-8"
)
_pay_file.setFormatter(logging.Formatter(
    "%(asctime)s | %(levelname)-8s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
))
payment_logger.addHandler(_pay_file)


def execute_batch_payment(
    records: list[dict],
    billing_month: str,
    executed_by: str,
    ip_address: str = None,
) -> dict:
    """
    Executes payment for all verified unpaid records in one atomic transaction.

    Args:
        records: list of record dicts (match_key, doctor_name, price, fee, etc.)
        billing_month: format 'YYYY-MM'
        executed_by: email of Finance user executing payment
        ip_address: IP address of Finance user (from request)

    Returns:
        dict with status, batch_id, and summary
    """
    batch_id = f"PAY-{billing_month}-{uuid.uuid4().hex[:8].upper()}"
    executed_at = datetime.utcnow()
    engine = get_app_engine()

    payment_logger.info(
        f"PAYMENT STARTED | batch_id={batch_id} | "
        f"billing_month={billing_month} | executed_by={executed_by} | "
        f"records={len(records)} | ip={ip_address}"
    )

    # ── Pre-flight validation ─────────────────────────────────────
    if not records:
        payment_logger.warning(f"PAYMENT ABORTED | batch_id={batch_id} | reason=no records")
        raise ValueError("No records to process. Payment aborted.")

    total_amount = sum(r["price"] for r in records)
    total_fee    = sum(r["doctor_fee"] for r in records)
    match_keys   = [r["match_key"] for r in records]

    # Check for duplicates within this batch itself
    if len(match_keys) != len(set(match_keys)):
        payment_logger.error(f"PAYMENT ABORTED | batch_id={batch_id} | reason=duplicate match_keys in batch")
        raise ValueError("Duplicate match_keys detected within batch. Payment aborted.")

    # ── Execute in single atomic transaction ──────────────────────
    with engine.begin() as conn:  # engine.begin() auto-commits or auto-rollbacks
        try:
            # Step 1: Double-check none of these are already paid
            # (DB UNIQUE constraint is the real guard, this is an early warning)
            existing = conn.execute(
                text("""
                    SELECT match_key FROM Payment_History
                    WHERE match_key IN :keys
                """),
                {"keys": tuple(match_keys)}
            ).fetchall()

            if existing:
                already_paid = [row[0] for row in existing]
                payment_logger.error(
                    f"PAYMENT ABORTED | batch_id={batch_id} | "
                    f"reason=already_paid | keys={already_paid}"
                )
                raise ValueError(
                    f"{len(already_paid)} records already paid: {already_paid}. "
                    f"Payment aborted — no records were modified."
                )

            # Step 2: Insert all records into Payment_History
            for record in records:
                conn.execute(
                    text("""
                        INSERT INTO Payment_History
                            (match_key, doctor_name, doctor_code, pricing_code,
                             xray_category, price, doctor_fee, verify_date,
                             paid_date, billing_month, paid_by)
                        VALUES
                            (:match_key, :doctor_name, :doctor_code, :pricing_code,
                             :xray_category, :price, :doctor_fee, :verify_date,
                             :paid_date, :billing_month, :paid_by)
                    """),
                    {
                        **record,
                        "paid_date":     date.today().isoformat(),
                        "billing_month": billing_month,
                        "paid_by":       executed_by,
                    }
                )

            # Step 3: Insert audit log entry — SUCCESS
            conn.execute(
                text("""
                    INSERT INTO Payment_Audit_Log
                        (batch_id, billing_month, executed_by, executed_at,
                         total_records, total_amount, total_fee,
                         status, match_keys_snapshot, ip_address)
                    VALUES
                        (:batch_id, :billing_month, :executed_by, :executed_at,
                         :total_records, :total_amount, :total_fee,
                         'SUCCESS', :snapshot, :ip)
                """),
                {
                    "batch_id":      batch_id,
                    "billing_month": billing_month,
                    "executed_by":   executed_by,
                    "executed_at":   executed_at,
                    "total_records": len(records),
                    "total_amount":  total_amount,
                    "total_fee":     total_fee,
                    "snapshot":      json.dumps(match_keys),
                    "ip":            ip_address,
                }
            )

            # engine.begin() auto-commits here if no exception raised
            payment_logger.info(
                f"PAYMENT SUCCESS | batch_id={batch_id} | "
                f"records={len(records)} | total_fee=฿{total_fee:,.2f} | "
                f"executed_by={executed_by}"
            )

            return {
                "status":        "success",
                "batch_id":      batch_id,
                "billing_month": billing_month,
                "total_records": len(records),
                "total_amount":  total_amount,
                "total_fee":     total_fee,
                "executed_at":   executed_at.isoformat(),
                "executed_by":   executed_by,
            }

        except Exception as e:
            # engine.begin() auto-rollbacks here — nothing was saved
            payment_logger.error(
                f"PAYMENT FAILED | batch_id={batch_id} | "
                f"error={str(e)} | executed_by={executed_by}"
            )

            # Try to record the FAILED attempt in audit log
            # (use a new connection since current one rolled back)
            try:
                with engine.begin() as audit_conn:
                    audit_conn.execute(
                        text("""
                            INSERT INTO Payment_Audit_Log
                                (batch_id, billing_month, executed_by, executed_at,
                                 total_records, total_amount, total_fee,
                                 status, error_message, match_keys_snapshot, ip_address)
                            VALUES
                                (:batch_id, :billing_month, :executed_by, :executed_at,
                                 :total_records, :total_amount, :total_fee,
                                 'FAILED', :error_msg, :snapshot, :ip)
                        """),
                        {
                            "batch_id":      batch_id,
                            "billing_month": billing_month,
                            "executed_by":   executed_by,
                            "executed_at":   executed_at,
                            "total_records": len(records),
                            "total_amount":  total_amount,
                            "total_fee":     total_fee,
                            "error_msg":     str(e),
                            "snapshot":      json.dumps(match_keys),
                            "ip":            ip_address,
                        }
                    )
            except Exception as audit_err:
                payment_logger.critical(
                    f"AUDIT LOG ALSO FAILED | batch_id={batch_id} | {audit_err}"
                )

            raise  # re-raise original error to API layer
```

### Payment Log Output Examples

```
# Normal successful payment:
2026-04-05 14:23:01 | INFO     | PAYMENT STARTED  | batch_id=PAY-2026-03-A1B2C3D4 | billing_month=2026-03 | executed_by=nattapong.j@chula.ac.th | records=83 | ip=192.168.1.45
2026-04-05 14:23:03 | INFO     | PAYMENT SUCCESS  | batch_id=PAY-2026-03-A1B2C3D4 | records=83 | total_fee=฿16,600.00 | executed_by=nattapong.j@chula.ac.th

# Attempted double payment (blocked):
2026-04-05 14:25:10 | INFO     | PAYMENT STARTED  | batch_id=PAY-2026-03-X9Y8Z7W6 | billing_month=2026-03 | executed_by=nattapong.j@chula.ac.th | records=83 | ip=192.168.1.45
2026-04-05 14:25:10 | ERROR    | PAYMENT ABORTED  | batch_id=PAY-2026-03-X9Y8Z7W6 | reason=already_paid | keys=['2026-03-15_DR001_HN123456_00270', ...]

# Failed payment (DB issue) — nothing was saved:
2026-04-05 14:30:00 | INFO     | PAYMENT STARTED  | batch_id=PAY-2026-03-M5N6O7P8 | ...
2026-04-05 14:30:31 | ERROR    | PAYMENT FAILED   | batch_id=PAY-2026-03-M5N6O7P8 | error=Connection timeout after 30s
```

### Payment Integrity Verification Query

Finance or coordinator can run this SQL anytime to verify a past payment batch:

```sql
-- Check a specific batch
SELECT
    batch_id,
    billing_month,
    executed_by,
    executed_at,
    total_records,
    total_amount,
    total_fee,
    status,
    error_message,
    ip_address
FROM Payment_Audit_Log
WHERE billing_month = '2026-03'
ORDER BY executed_at DESC;

-- Cross-check: count records in Payment_History for that month
SELECT
    doctor_name,
    COUNT(*)           AS case_count,
    SUM(price)         AS total_price,
    SUM(doctor_fee)    AS total_fee,
    MIN(paid_date)     AS paid_date,
    paid_by
FROM Payment_History
WHERE billing_month = '2026-03'
GROUP BY doctor_name, paid_by
ORDER BY doctor_name;
```

---

## 📊 Observability & Integrity — Summary Table

| Concern | Solution | Where to Look |
| --- | --- | --- |
| App is down | `/api/health` endpoint | Browser → `http://server:8000/api/health` |
| DB connection failed | Health check + error.log | `backend/logs/error.log` |
| Which user caused an issue | Request middleware log | `backend/logs/app.log` |
| App performance slow | Request duration in logs | `backend/logs/app.log` — look for high duration_ms |
| Payment executed by whom | Payment_Audit_Log table | Query `Payment_Audit_Log` by billing_month |
| Was payment fully successful | Payment_Audit_Log status column | status = 'SUCCESS' or 'FAILED' |
| Which records were paid | match_keys_snapshot in audit log | JSON list of all match_keys in that batch |
| Double payment attempted | Blocked by UNIQUE constraint + logged | `backend/logs/payment.log` — PAYMENT ABORTED entries |
| Payment failed halfway | Atomic rollback — nothing saved | `backend/logs/payment.log` — PAYMENT FAILED entry |
| Reconstruct any past payment | Payment_History + Audit_Log | Cross-query both tables by billing_month |
