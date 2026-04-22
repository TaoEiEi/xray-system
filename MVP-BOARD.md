# xray-system MVP Board
_Last flushed: 2026-04-11 | 5 items archived total_ | _Next Task ID: 9_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress
- [ ] Task 9: VPN systemd service, ODBC stack install, DB connectivity smoke test (MVP) [PAIR][IMP] | [xray-system] | shaped 2026-04-22 | First Phase 2 task — promote openfortivpn to systemd (basic Restart=on-failure, survives reboot), install ODBC Driver 17 + unixodbc + uv-managed pyodbc at `apps/xray-system/backend/`, smoke test `SELECT @@VERSION` + identity check on both DBs from the venv, `.env.example` with commented variables, 1-page `docs/ops/vpn-recovery.md` runbook for credential-failure recovery, `PLAN.md` updates. MVP-scoped: rate-limit policy, healthcheck timer, gitleaks pre-commit, infra/ IaC, and production-gaps ledger all consciously deferred to Phase 3. Driven by the 10-day window (target ~2026-05-02) for real usable Phase 2.

### Done
- [x] Task 8: Phase 1 polish pass, DEMO.md presenter script, root README refresh, favicon, FinancePayroll empty-state polish, and CHANGELOG flush to close Phase 1 [PAIR][IMP] | [xray-system] | 2026-04-11 | Phase 1 closes at 5/5 exit criteria with a 191-line 6-act DEMO.md presenter script, project-specific README, 475-byte stethoscope favicon (down from 9,522-byte Vite default), empty-state KPI polish on FinancePayroll, and the Rule 16 proactive flush archiving Tasks 1–5 to CHANGELOG.md
- [x] Task 7: Finance screens (Payroll Preview + Payment History) + PaymentContext + interactive PaymentModal with mocked atomic execution [PAIR][IMP] | [xray-system] | 2026-04-11 | Phase 1 screens close at 5/5 with a session-scoped PaymentContext state overlay enabling atomic mock payment (฿7,400 / ฿1,480 fee across 8 unpaid verified records for billing month 2026-04); ticks 3 exit criteria simultaneously (all 5 screens built, role switching works for all 3 roles, payment modal functional end-to-end), leaving only "ready to present to executives" for Task 8 polish
- [x] Task 6: Coordinator screens (All Cases + Unmatched) reusing CasesTable and SLABadge [PAIR][IMP] | [xray-system] | 2026-04-10 | Third role's screens landing with 36 cases sorted by urgency (Overdue first) and 4 unmatched across all doctors; also includes one-line DemoRoleBanner auto-navigate fix so role pills land on the right screen during live demos; zero CSS bundle growth proves the Task 5 component reuse pattern

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
