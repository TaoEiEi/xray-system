# xray-system MVP Board
_Last flushed: 2026-04-10 | 0 items archived total_ | _Next Task ID: 8_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress

#### Task 7: Finance screens (Payroll Preview + Payment History) + PaymentContext + interactive PaymentModal with mocked atomic execution
**Type:** Implementation
**Assigned:** AI Implementor (Claude)
**Planet:** xray-system

**Problem:**
Finance role's sidebar links currently all 404. Without Finance screens, the Phase 1 demo can't show the payroll workflow, the Payment Modal can't demonstrate atomic execution, and the executive audience can't see the financial reconciliation story. Three exit criteria are blocked: "All 5 screens built", "Role switching works", and "Payment modal functional end-to-end".

**Solution:**
1. Extract `src/components/SummaryHeader.jsx` from file-local copies in DoctorPage + CoordinatorPage (Q5 (a) three-strikes met).
2. Create `src/mocks/paymentBatches.js` with one static historical batch matching Payment_Audit_Log shape (Q1 (a)).
3. Create `src/context/PaymentContext.jsx` — session-scoped state overlay on cases.js with `isCasePaid`, `getUnpaidVerifiedCases`, `getAllBatches`, `executePayment`. Mirrors spec API surface for Phase 2 swap.
4. Create `src/components/PaymentModal.jsx` — 3-phase modal (confirm/executing/success) with ESC + overlay-click close, doctor breakdown, 800 ms simulated delay, Thai labels. Success-only per Q2 (a).
5. Create `src/pages/FinancePage.jsx` with 2 exports: FinancePayroll (with KPI row + CasesTable + Execute button + modal trigger) and FinanceHistory (inline batches table with SUCCESS/FAILED pill). CURRENT_BILLING_MONTH hardcoded to '2026-04' per Q3 (a).
6. Update `src/App.jsx` — wrap with PaymentProvider, add 4 finance routes; `/finance/cases` and `/finance/unmatched` reuse CoordinatorCases/CoordinatorUnmatched directly per Q4 (a).
7. Update `src/pages/DoctorPage.jsx` and `src/pages/CoordinatorPage.jsx` — remove local SummaryHeader, add import from `../components/SummaryHeader`.
8. Verify: build / lint / dev server smoke test (finance role login, Payroll Preview shows 8 unpaid verified, Execute button triggers modal, modal shows doctor breakdown, confirm → spinner → success → preview empties → history shows new batch + static batch).
9. Update PLAN.md — tick Task 7 + tick 3 exit criteria (screens 5/5, role switching, payment modal). Update MVP-BOARD.md per closure.

**Rabbit Holes:**
- No mutation of cases.js — use PaymentContext state overlay.
- No failure simulation in modal (Q2 (a) success-only).
- No billing month selector (Q3 (a) hardcoded).
- No FinanceCases / FinanceUnmatched files (Q4 (a) direct reuse).
- No paid_by field added to cases.js.
- No localStorage persistence of PaymentContext.
- No new design tokens.
- No new npm dependencies.
- No changes to CasesTable, SLABadge, Sidebar, AppLayout, AuthContext, mocks/cases.js, mocks/users.js, utils/routes.js, DemoRoleBanner.
- No focus trap / aria-live on modal (ESC + overlay click + aria-modal sufficient).
- No createPortal (inline render is fine).
- No real atomic state machine (React batch update = atomic enough for demo).
- No StatusBadge for batch status pill (inline since single consumer).
- No print/export actions.
- No drill-down navigation from batch rows.
- No mobile responsive work.

**No-Gos:**
- No real auth, JWT, backend, API, DB, tests, Storybook, TypeScript.
- No failure simulation.
- No new dependencies or tokens.
- No changes outside listed files.
- No CI/CD, Docker changes.

### Done
- [x] Task 6: Coordinator screens (All Cases + Unmatched) reusing CasesTable and SLABadge [PAIR][IMP] | [xray-system] | 2026-04-10 | Third role's screens landing with 36 cases sorted by urgency (Overdue first) and 4 unmatched across all doctors; also includes one-line DemoRoleBanner auto-navigate fix so role pills land on the right screen during live demos; zero CSS bundle growth proves the Task 5 component reuse pattern
- [x] Task 5: Login page + Doctor screens (To-Do / Verified / Unmatched) with shared CasesTable + SLABadge [PAIR][IMP] | [xray-system] | 2026-04-10 | First Phase 1 screens — Login + 3 Doctor tabs with reusable CasesTable and Thai SLA badge pills (ตรงเวลา/เตือน/เกินกำหนด/เสร็จสิ้น); ticks the "SLA badges render correctly across statuses" exit criterion, the first exit criterion met in Phase 1
- [x] Task 4: Mock data, AuthContext, and shared layout chrome (Sidebar + demo role switcher) [PAIR][IMP] | [xray-system] | 2026-04-10 | Foundation pieces (40-case mock fixture, AuthContext with localStorage role persistence, role-aware Sidebar, amber DEMO MODE banner) so Phase 1 screen tasks 5–8 can drop content into a verified layout slot
- [x] Task 3: Generate design system and apply Tailwind theme tokens [PAIR][IMP] | [xray-system] | 2026-04-10 | Lock sky-blue + amber palette and IBM Plex Sans Thai (Latin+Thai) into Tailwind v4 @theme as semantic tokens so all Phase 1 screens consume one design vocabulary
- [x] Task 2: Scaffold Phase 1 frontend project [PAIR][IMP] | [xray-system] | 2026-04-10 | Stand up Vite + React 19 + Tailwind v4 + Router foundation so Phase 1 design system, mock data, and demo screens have a verified place to land
- [x] Task 1: Save CUSDC X-Ray System Project Specification [ME][IMP] | [xray-system] | 2026-04-10 | Saved full project blueprint v1.0 to docs/research/cusdc-xray-spec-v1.md covering business logic, 5 screens, 3 roles, database schema, API endpoints, payment integrity, and observability design. Source of truth for all Phase 1 and Phase 2 work.

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
