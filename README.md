# CUSDC X-Ray Tracking & Payroll Reconciliation System

> An internal on-premise web application for **Chulalongkorn University Special Dental Clinic (CUSDC)** that tracks X-ray reading tasks across ~10 dentists, calculates monthly doctor payroll (20% of procedure price), and prevents double payment via an atomic batch payment flow.

**Current phase:** Phase 1 Executive Demo — clickable mock-data demo of all 5 key screens, ready for presentation to clinic leadership.

---

## What This System Does

CUSDC currently reconciles monthly X-ray payroll by cross-referencing two legacy systems manually:

- **MOR** — the billing system (what was charged)
- **PCC** — the clinical system (what was verified)

The manual process is slow, error-prone, and occasionally produces double payments or missed verifications. This system replaces that workflow with:

1. A role-aware web UI for dentists, coordinators, and finance staff
2. Automatic reconciliation between MOR and PCC with unmatched-record detection
3. Atomic batch payment with full audit trail and double-payment prevention
4. SLA tracking (On Track / Warning / Overdue / Completed) per the clinic's 7-day verification rule

Phase 1 runs entirely on mock data so clinic executives can see the full workflow end-to-end before Phase 2 connects to the real databases.

---

## Tech Stack

| Layer | Phase 1 (current) | Phase 2 (real backend) |
|---|---|---|
| Frontend | React 19 + Vite 8 + Tailwind v4 + react-router-dom 7 | (unchanged — API swap only) |
| Typography | IBM Plex Sans Thai (Latin + Thai single-family) | (unchanged) |
| Icons | lucide-react | (unchanged) |
| State | React Context + in-memory overlays | React Context + API clients |
| Data | Static mock fixtures (40 cases, 3 users, 1 historical batch) | FastAPI + MS SQL Server (MOR + PCC + App DBs) |
| Auth | Mock (email validation only, any password) | JWT via `/api/auth/login` with bcrypt |
| Deployment | Local dev server | On-premise clinic Windows Server (LAN only) |

---

## Project Structure

```
.
├── apps/xray-system/
│   ├── PLAN.md                      # Phased roadmap (Phase 1 / 2 / 3)
│   ├── DEMO.md                      # Executive demo presenter script
│   ├── design-system/
│   │   ├── MASTER.md                # Design system source of truth (skill output + deviations)
│   │   └── pages/                   # Per-page overrides (currently empty)
│   └── frontend/                    # Vite + React 19 app
│       ├── src/
│       │   ├── App.jsx              # Router + AuthProvider + PaymentProvider
│       │   ├── context/             # AuthContext, PaymentContext
│       │   ├── components/          # Sidebar, CasesTable, SLABadge, PaymentModal, DemoRoleBanner, ...
│       │   ├── pages/               # LoginPage, DoctorPage, CoordinatorPage, FinancePage
│       │   ├── mocks/               # cases.js (40), users.js (3), paymentBatches.js (1)
│       │   ├── utils/               # routes.js (getRoleLanding helper)
│       │   └── index.css            # Tailwind v4 @theme tokens (14 colors, 2 fonts, 3 radii, 4 shadows)
│       ├── public/
│       │   └── favicon.svg          # Stethoscope on sky-blue
│       └── index.html
├── docs/research/
│   └── cusdc-xray-spec-v1.md        # Authoritative spec (v1) — source of truth for Phase 1 and Phase 2
├── AGENTS.md                        # Global governance rules for all AI agents
├── ADVISOR.md                       # Loop 1 (Shaping) behavior contract
├── IMPLEMENTOR.md                   # Loop 2 (Building) behavior contract
├── MVP-BOARD.md                     # Active task board (single source of truth)
├── CHANGELOG.md                     # Task history (flushed from MVP-BOARD.md at milestones)
└── README.md                        # This file
```

---

## Quickstart

```bash
cd apps/xray-system/frontend
npm install
npm run dev
```

Then open `http://localhost:5173/` in your browser.

### Demo accounts (Phase 1 mock)

| Role | Email | Password |
|---|---|---|
| Doctor | `doctor.test@chula.ac.th` | _(any password)_ |
| Coordinator | `coord.test@chula.ac.th` | _(any password)_ |
| Finance | `finance.test@chula.ac.th` | _(any password)_ |

Or use the amber **DEMO MODE** banner at the top of the app to switch roles without re-logging-in.

---

## Running the Executive Demo

See [`apps/xray-system/DEMO.md`](apps/xray-system/DEMO.md) for the full presenter script — a 6-act, ~12-minute walk-through covering all 5 screens, the atomic payment flow, and prepared answers to likely executive questions.

---

## Phase 1 Exit Criteria Status

- [x] All 5 key screens built with mock data (Login, Doctor, Coordinator, Finance Payroll, Finance Payment Modal)
- [x] Role switching works (doctor / coordinator / finance)
- [x] SLA badges render correctly across statuses (ตรงเวลา / เตือน / เกินกำหนด / เสร็จสิ้น)
- [x] Payment modal functional end-to-end (mocked atomic execution)
- [x] Ready to present to executives (demo script + polish pass complete)

**Phase 1 is closed.** Phase 2 work begins after executive approval — see `apps/xray-system/PLAN.md` for the phased roadmap.

---

## Governance

This project follows the Core Ecosystem governance workflow:

- **AGENTS.md** — Global rules for all AI agents (Rules 1–16 including Epistemic Standards and the Sovereign Workflow)
- **ADVISOR.md** — Loop 1 (Shaping) behavior contract for AI advisors
- **IMPLEMENTOR.md** — Loop 2 (Building) behavior contract for AI implementors
- **MVP-BOARD.md** — Single source of truth for active tasks, WIP limit 2, Done column capped at 10
- **CHANGELOG.md** — Historical record of completed tasks, flushed from MVP-BOARD.md at milestone boundaries

Every commit in this repo has a `Why:` line and a `Note:` line documenting the decision. See `git log` for the full trail.
