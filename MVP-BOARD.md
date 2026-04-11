# xray-system MVP Board
_Last flushed: 2026-04-11 | 5 items archived total_ | _Next Task ID: 9_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress

#### Task 8: Phase 1 polish pass, DEMO.md presenter script, root README refresh, favicon, FinancePayroll empty-state polish, and CHANGELOG flush to close Phase 1
**Type:** Implementation
**Assigned:** AI Implementor (Claude)
**Planet:** xray-system

**Problem:**
Phase 1's code is complete but the demo lacks the connective tissue needed for a live presentation: no presenter script, no tailored README, a generic Vite favicon in the browser tab, and a flat empty state on FinancePayroll after payment executes. The board is 3 items away from the hard flush threshold and Phase 1 close is the natural milestone to clear it.

**Solution:**
1. Manual rehearsal pass via curl probes across all 5 screens × 3 roles — catalog any serialization/routing issues.
2. Create `apps/xray-system/DEMO.md` — 6-act presenter script (~200 lines) covering pre-demo checklist, narrative, 3 role views, payment flow, Phase 2 preview, known session behavior, backup plan, Q&A prep.
3. Replace `apps/xray-system/frontend/public/favicon.svg` with a Stethoscope SVG matching the Sidebar logo identity (primary-color rounded background, white stethoscope stroke).
4. Update root `README.md` (not a planet README per Q4 (a)) to describe the actual project: purpose, tech stack, structure, quickstart, demo accounts, link to DEMO.md.
5. Polish fix: wrap FinancePayroll KPI row in `{records.length > 0 && ...}` so empty state is clean.
6. Skip Coordinator filter UI per Q1 (c).
7. CHANGELOG flush per Q2 (a): archive Tasks 1–5 to `CHANGELOG.md`, remove from `MVP-BOARD.md` Done, update `_Last flushed:_` header to `2026-04-11 | 5 items archived total`.
8. Verify: build / lint / dev server smoke test (all 5 screens serve correctly, favicon serves the new SVG, DEMO.md exists, README updated, CHANGELOG has archived entries, MVP-BOARD flushed).
9. Update PLAN.md: tick Task 8 AND tick the final "Ready to present to executives" exit criterion → Phase 1 closes at 5/5.
10. Update MVP-BOARD.md per standard closure.

**Rabbit Holes:**
- No tests, Playwright, Storybook, TypeScript.
- No new npm dependencies.
- No new @theme tokens.
- No new shared components.
- No changes to mock data files.
- No governance file edits.
- No CI/CD.
- No session persistence for PaymentContext.
- No cross-browser polyfills.
- No i18n library.
- No planet-level README (Q4 (a) root only).
- No Phase 2 code.
- No `.claude/` modifications.
- No vite.config.js / eslint.config.js / package.json / package-lock.json / index.html edits.

**No-Gos:**
- No Phase 2 work.
- No tests.
- No new dependencies or tokens.
- No edits outside: `apps/xray-system/DEMO.md` (new), `README.md`, `apps/xray-system/frontend/public/favicon.svg`, `apps/xray-system/frontend/src/pages/FinancePage.jsx`, `CHANGELOG.md`, `MVP-BOARD.md`, `apps/xray-system/PLAN.md`.

### Done
- [x] Task 7: Finance screens (Payroll Preview + Payment History) + PaymentContext + interactive PaymentModal with mocked atomic execution [PAIR][IMP] | [xray-system] | 2026-04-11 | Phase 1 screens close at 5/5 with a session-scoped PaymentContext state overlay enabling atomic mock payment (฿7,400 / ฿1,480 fee across 8 unpaid verified records for billing month 2026-04); ticks 3 exit criteria simultaneously (all 5 screens built, role switching works for all 3 roles, payment modal functional end-to-end), leaving only "ready to present to executives" for Task 8 polish
- [x] Task 6: Coordinator screens (All Cases + Unmatched) reusing CasesTable and SLABadge [PAIR][IMP] | [xray-system] | 2026-04-10 | Third role's screens landing with 36 cases sorted by urgency (Overdue first) and 4 unmatched across all doctors; also includes one-line DemoRoleBanner auto-navigate fix so role pills land on the right screen during live demos; zero CSS bundle growth proves the Task 5 component reuse pattern

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
