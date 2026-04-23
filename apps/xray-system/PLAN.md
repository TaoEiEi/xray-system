# xray-system — Phased Roadmap

> This file defines the phased implementation plan for the CUSDC X-Ray Tracking & Payroll Reconciliation System.
> Owned by the Human Architect. Agents read this for sequencing context.
> Tasks are shaped and executed through MVP-BOARD.md — this file provides the roadmap, not a parallel track.

## 🎯 Current Phase
**Phase 2: Real Backend**

---

## Phase 1: Executive Demo

**Goal:** Build a clickable, mock-data-driven demo of all 5 key screens, ready to present to clinic executives for buy-in before backend work begins.

**Exit Criteria:**
- [x] All 5 key screens built with mock data
- [x] Role switching works (doctor / coordinator / finance)
- [x] SLA badges render correctly across statuses
- [x] Payment modal functional end-to-end (mocked)
- [x] Ready to present to executives

**Tasks:**
- [x] Task 2: Scaffold Phase 1 frontend project — Stand up Vite + React 19 + Tailwind v4 + Router foundation
- [x] Task 3: Generate design system and apply Tailwind theme tokens — Sky-blue + amber palette, IBM Plex Sans Thai, semantic SLA colors
- [x] Task 4: Mock data, AuthContext, and shared layout chrome — 40-case fixture, role context, Sidebar, amber DEMO MODE banner
- [x] Task 5: Login page + Doctor screens (To-Do / Verified / Unmatched) with shared CasesTable + SLABadge — First screens landing; Thai SLA badges tick the first exit criterion
- [x] Task 6: Coordinator screens (All Cases + Unmatched) reusing CasesTable and SLABadge — Third role's screens with urgency sort; DemoRoleBanner auto-nav fix; zero CSS bundle growth proves reuse pattern
- [x] Task 7: Finance screens (Payroll Preview + Payment History) + PaymentContext + interactive PaymentModal — Phase 1 screens close at 5/5; ticks 3 exit criteria (screens, role switching, payment modal)
- [x] Task 8: Phase 1 polish pass, DEMO.md presenter script, root README, favicon, FinancePayroll empty-state polish, and CHANGELOG flush — Phase 1 closes at 5/5; ticks the final "Ready to present to executives" exit criterion

**Phase 1 Status:** ✅ Complete (2026-04-11). All 5 exit criteria ticked. Ready for Phase 2 shaping.

**Notes:** This phase is presentation-driven. No real database, no auth, no production concerns. Mock data should reflect realistic clinic workflow so executives can make decisions about Phase 2 scope.

---

## Phase 2: Real Backend

**Goal:** Replace mock data with a live FastAPI service backed by the clinic's MS SQL Server (MOR/PCC schemas), with all API endpoints functional.

**Exit Criteria:**
- [ ] FastAPI + MS SQL Server connected
- [ ] Real MOR/PCC data flowing through the API
- [ ] All API endpoints functional
- [ ] Frontend swapped from mock to real API with no UI regressions

**Target:** Usable by clinic staff for real Phase 2 workflow by ~2026-05-02 (10-day window from 2026-04-22).

**Tasks:**
- [x] Task 9: VPN systemd service + ODBC stack install + DB connectivity smoke test (MVP) — Promoted openfortivpn to systemd service (enabled, survives reboot); installed ODBC Driver 18 + uv/pyodbc at `apps/xray-system/backend/`; smoke test passes `SELECT @@VERSION` against both DBs (SQL 2019 on MOR, SQL 2008 SP4 on PCC via process-local `openssl_legacy.cnf` workaround for TLS 1.0 pre-login); 1-page `docs/ops/vpn-recovery.md` committed. Driver bumped from 17 → 18 because MS dropped 17 from the Ubuntu 24.04 repo.
- [x] Task 10: FastAPI scaffolding + MOR/PCC query service + case endpoints (MVP) — `app/` package with FastAPI + pydantic-settings + pandas; five read-only `/api/cases/*` endpoints returning JSON matching Phase 1 `CASES` schema; mock bearer-token auth; CORS for Vite dev origin; `run.py` wrapper sets OPENSSL_CONF before any FastAPI imports. Verified against real MOR + PCC data. Payment endpoints + real auth deferred.
- [x] Task 11: Frontend wire-up for Doctor + Coordinator screens on real API (MVP) — `src/api/client.js` + `useCases` hook; DoctorPage (3 tabs) and CoordinatorPage (2 tabs) swapped mock `CASES` for real API; AuthContext derived bearer token; real doctor_code in MOCK_USERS; loading/error/retry states; backend type coercion for PCC-only rows + CORS fix for `server:5173`. FinancePage stays on mock until Task 13.
- [ ] Task 12: Real auth with admin-initiated onboarding (MVP) — SQLite App DB at `backend/data/cusdc_xray_app.db` with `user_credentials` table; bcrypt passwords via passlib; JWT sessions via python-jose (HS256, 24h); `/api/auth/login` + `/api/auth/change-password` + admin-only `/api/admin/users` endpoints; `scripts/admin.py` CLI for bootstrap; LoginPage rewrite with Doctor/Admin mode toggle, doctor-name dropdown from `/api/doctors`, forced password change on first login; ChangePasswordPage; real JWT flows through AuthContext. Closes the doctor-impersonation gap. No self-service reset — admin resets via CLI or Task 14 admin UI.
- [ ] Task 13: Finance screens + payment endpoints (MVP) — `/api/payment/preview` + `/api/payment/execute` + `/api/payment/history` against the App DB `payment_history` + `payment_batches` tables (new in Task 13); atomic SQLite transaction for batch payment to prevent double-pay; swap FinancePayroll + FinanceHistory from mock to real; PaymentModal wired to real execute endpoint.
- [ ] Task 14: Admin backend MVP — `/admin` role-gated route with user list (doctor_code, name, has_password_set, last_login_at) + "Reset Password" button that generates a new temp password and displays once to the admin. Expands in Phase 3 to monitoring/audit pages.

**Notes:** ODBC Driver for SQL Server required. Spec queries validated against live DBs on 2026-04-22 (see `docs/research/phase2/spec-validation-2026-04-22.md`). Read paths live; writes land only in the App DB — MOR + PCC remain strictly read-only forever (enforced in `app/db.py`, rechecked by CI in Phase 3). Shared-credential posture (CUSDC/1234 VPN, sa/sysadmin on dentdms) accepted for Phase 2 — clinic IT escalation deferred. Post-Task-11 decision: real auth advanced from Phase 3 into Phase 2 after doctor-impersonation risk was surfaced (Task 12).

---

## Phase 3: Production Deploy

**Goal:** Deploy the system on the clinic's Windows Server, onboard real user accounts, and validate with real staff in production conditions.

**Exit Criteria:**
- [ ] Deployed on clinic Windows Server
- [ ] Real user accounts created and tested
- [ ] ODBC Driver installed and verified
- [ ] Tested with real staff (front desk, dentists, payroll, admin)
- [ ] Rollback plan documented

**Tasks:**
- [ ] Task [N]: [Task name] — [one-line scope]

**Notes:** Windows Server deployment is the highest-risk step — coordinate with clinic IT for firewall, service accounts, and ODBC driver installation. Run parallel with existing process for at least one payroll cycle before cutover.
