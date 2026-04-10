# xray-system MVP Board
_Last flushed: 2026-04-10 | 0 items archived total_ | _Next Task ID: 6_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress

#### Task 5: Login page + Doctor screens (To-Do / Verified / Unmatched) with shared CasesTable + SLABadge
**Type:** Implementation
**Assigned:** AI Implementor (Claude)
**Planet:** xray-system

**Problem:**
Phase 1 has a foundation but no actual screens. The executive demo requires a Login flow and at least one role's dashboard with realistic data rendering. Without a `CasesTable` component, each screen task would reinvent the table. Without an `SLABadge` component, SLA visual semantics would be inconsistent across screens and the "SLA badges render correctly across statuses" exit criterion can't be ticked. Without a Login screen, the 5-screens exit criterion is incomplete.

**Solution:**
1. `src/utils/routes.js` — `getRoleLanding(role)` helper used by index redirect and post-login navigation.
2. `src/components/SLABadge.jsx` — Thai-labeled pill (Q3 (b)): ตรงเวลา / เตือน / เกินกำหนด / เสร็จสิ้น with success/warning/destructive/primary tokens.
3. `src/components/CasesTable.jsx` — single configurable table (Q4 (a), deviation from spec's separate UnmatchedTable) with `showDoctorColumn` + `showUnmatchedSourceColumn` props.
4. `src/pages/LoginPage.jsx` — centered card with email + password + submit + demo hint block (Q6 (a)); email validation only (Q5 (b)); soft gatekeeper (Q2 (b)).
5. `src/pages/DoctorPage.jsx` — 3 named exports DoctorTodo / DoctorVerified / DoctorUnmatched with file-local selector functions.
6. Update `src/components/AppLayout.jsx` — add `<Navigate to="/login" />` guard when `user === null`.
7. Update `src/App.jsx` — add `/login` route (outside layout) and `/doctor/{todo,verified,unmatched}` routes (inside AppLayout); replace Placeholder with `IndexRedirect` that role-redirects per Q1 (a).
8. Verify: build / lint / dev server smoke test (login flow, role switching, Thai SLA badges, doctor filtering, sidebar nav).
9. Update PLAN.md — tick Task 5 in Phase 1 tasks AND tick the "SLA badges render correctly across statuses" exit criterion.
10. Update MVP-BOARD.md per standard closure.

**Rabbit Holes:**
- No Coordinator, Finance, or Payment Modal screens (Tasks 6–8).
- No StatusBadge (A/S/R/V deferred).
- No separate UnmatchedTable file (absorbed into CasesTable per Q4 (a)).
- No selectors in mocks/cases.js — keep per-consumer.
- No new npm dependencies.
- No @theme token changes.
- No AuthContext default user change (Q2 (b) preserves doctor default).
- No DemoRoleBanner or Sidebar changes.
- No date/form libraries.
- No mobile responsive work (<1024px).
- No row-click drill-downs.
- No global loading states.

**No-Gos:**
- No other role pages or data components.
- No backend, real auth, tests, Storybook, TypeScript.
- No new dependencies or token additions.
- No changes to Task 4 mock data.
- No edits to `vite.config.js`, `eslint.config.js`, `index.html`, `package.json`, `package-lock.json`.
- No edits outside `src/{App.jsx, components/AppLayout.jsx, components/CasesTable.jsx (new), components/SLABadge.jsx (new), pages/LoginPage.jsx (new), pages/DoctorPage.jsx (new), utils/routes.js (new)}`, `apps/xray-system/PLAN.md`, `MVP-BOARD.md`.

### Done
- [x] Task 4: Mock data, AuthContext, and shared layout chrome (Sidebar + demo role switcher) [PAIR][IMP] | [xray-system] | 2026-04-10 | Foundation pieces (40-case mock fixture, AuthContext with localStorage role persistence, role-aware Sidebar, amber DEMO MODE banner) so Phase 1 screen tasks 5–8 can drop content into a verified layout slot
- [x] Task 3: Generate design system and apply Tailwind theme tokens [PAIR][IMP] | [xray-system] | 2026-04-10 | Lock sky-blue + amber palette and IBM Plex Sans Thai (Latin+Thai) into Tailwind v4 @theme as semantic tokens so all Phase 1 screens consume one design vocabulary
- [x] Task 2: Scaffold Phase 1 frontend project [PAIR][IMP] | [xray-system] | 2026-04-10 | Stand up Vite + React 19 + Tailwind v4 + Router foundation so Phase 1 design system, mock data, and demo screens have a verified place to land
- [x] Task 1: Save CUSDC X-Ray System Project Specification [ME][IMP] | [xray-system] | 2026-04-10 | Saved full project blueprint v1.0 to docs/research/cusdc-xray-spec-v1.md covering business logic, 5 screens, 3 roles, database schema, API endpoints, payment integrity, and observability design. Source of truth for all Phase 1 and Phase 2 work.

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
