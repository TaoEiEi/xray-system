# xray-system MVP Board
_Last flushed: 2026-04-11 | 5 items archived total_ | _Next Task ID: 9_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress
- [ ] Task 12: Real auth with admin-initiated onboarding (MVP) [PAIR][IMP] | [xray-system] | shaped 2026-04-23 | Fourth Phase 2 task — SQLite App DB at `backend/data/cusdc_xray_app.db` with `user_credentials` table (schema-on-startup); bcrypt via passlib; JWT via python-jose (HS256, 24h); `/api/auth/login`, `/api/auth/change-password`, admin-only `/api/admin/users` CRUD; `scripts/admin.py` CLI for bootstrap + reset; LoginPage rewrite with Doctor/Admin mode toggle, doctor dropdown from `/api/doctors`, "ลืมรหัสผ่าน?" modal with ADMIN_CONTACT_TEXT placeholder; ChangePasswordPage for forced password change on first login; real JWT + role through AuthContext + localStorage persistence + ProtectedRoute guard. Admin username = `admin`. Closes doctor-impersonation gap surfaced post-Task-11. No self-service reset, no email, no 2FA, no account lockout — all deferred to Task 14 UI or Phase 3.

### Done
- [x] Task 11: Frontend wire-up — Doctor + Coordinator screens on real API (MVP) [PAIR][IMP] | [xray-system] | 2026-04-23 | Third Phase 2 task — `src/api/client.js` fetch wrapper + `src/hooks/useCases.js` hook; DoctorPage (3 tabs) and CoordinatorPage (2 tabs) replaced mock `CASES` import with real API; AuthContext exposes derived bearer token (replaced with real JWT in Task 12); `MOCK_USERS.doctor.doctor_code = '5376305732'` (real clinic code); loading/error/retry states in Thai; `VITE_API_BASE_URL` via gitignored .env. Mid-task backend fixes: CORS extended to `http://server:5173` LAN hostname; type coercion helpers in `services/query.py` fix 500 on `/api/cases/unmatched` (PCC-only rows have int `hn` that failed Pydantic str validation). FinancePage remains on mock — Task 13 swaps it when payment endpoints land.
- [x] Task 10: FastAPI scaffolding + MOR/PCC query service + case endpoints (MVP) [PAIR][IMP] | [xray-system] | 2026-04-23 | Second Phase 2 task — `app/` package at `apps/xray-system/backend/` with FastAPI + pydantic-settings + pandas; implements spec's MOR_QUERY + PCC_QUERY + positional merge per `cusdc-xray-spec-v1.md` L306–461; five read-only endpoints (`/api/cases/todo|verified|unmatched|all|unmatched/all`) returning JSON matching Phase 1 `CASES` shape; mock bearer auth (any token accepted); CORS for Vite dev origin verified against real data — first API call returned 2026-02-22 cases with `sla_status=Overdue` as expected. `run.py` wrapper sets OPENSSL_CONF before any FastAPI/starlette imports to work around the libssl-init-order issue with SQL 2008. Payment endpoints, JWT auth, writes, tests deferred.
- [x] Task 9: VPN systemd service, ODBC stack install, DB connectivity smoke test (MVP) [PAIR][IMP] | [xray-system] | 2026-04-23 | First Phase 2 task — openfortivpn as systemd service (enabled, survives reboot); ODBC Driver 18 + unixodbc + uv-managed pyodbc at `apps/xray-system/backend/`; smoke test passes against both DBs end-to-end (`SELECT @@VERSION` + identity check, PCC via process-local `openssl_legacy.cnf` to allow TLS 1.0 pre-login for SQL 2008 SP4); `docs/ops/vpn-recovery.md` runbook; `.env.example` with commented TLS/encryption notes. Driver bumped from 17→18 mid-task because MS dropped msodbcsql17 from the noble repo. Rate-limit policy, healthcheck timer, IaC, gitleaks, and production-gaps ledger consciously deferred to Phase 3 per MVP scope.
- [x] Task 8: Phase 1 polish pass, DEMO.md presenter script, root README refresh, favicon, FinancePayroll empty-state polish, and CHANGELOG flush to close Phase 1 [PAIR][IMP] | [xray-system] | 2026-04-11 | Phase 1 closes at 5/5 exit criteria with a 191-line 6-act DEMO.md presenter script, project-specific README, 475-byte stethoscope favicon (down from 9,522-byte Vite default), empty-state KPI polish on FinancePayroll, and the Rule 16 proactive flush archiving Tasks 1–5 to CHANGELOG.md
- [x] Task 7: Finance screens (Payroll Preview + Payment History) + PaymentContext + interactive PaymentModal with mocked atomic execution [PAIR][IMP] | [xray-system] | 2026-04-11 | Phase 1 screens close at 5/5 with a session-scoped PaymentContext state overlay enabling atomic mock payment (฿7,400 / ฿1,480 fee across 8 unpaid verified records for billing month 2026-04); ticks 3 exit criteria simultaneously (all 5 screens built, role switching works for all 3 roles, payment modal functional end-to-end), leaving only "ready to present to executives" for Task 8 polish
- [x] Task 6: Coordinator screens (All Cases + Unmatched) reusing CasesTable and SLABadge [PAIR][IMP] | [xray-system] | 2026-04-10 | Third role's screens landing with 36 cases sorted by urgency (Overdue first) and 4 unmatched across all doctors; also includes one-line DemoRoleBanner auto-navigate fix so role pills land on the right screen during live demos; zero CSS bundle growth proves the Task 5 component reuse pattern

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
- **Cache for useCases hook** — each tab switch refetches; add in-memory cache with 30-60s TTL, or switch to TanStack Query if multiple caching use cases emerge. UX polish, not blocking. Good fit after Task 14.
