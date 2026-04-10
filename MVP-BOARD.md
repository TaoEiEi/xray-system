# xray-system MVP Board
_Last flushed: 2026-04-10 | 0 items archived total_ | _Next Task ID: 7_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress

#### Task 6: Coordinator screens (All Cases + Unmatched) reusing CasesTable and SLABadge
**Type:** Implementation
**Assigned:** AI Implementor (Claude)
**Planet:** xray-system

**Problem:**
Coordinator role's sidebar nav links point to `/coordinator/cases` and `/coordinator/unmatched`, but no route components are mounted at those paths. Clicking the sidebar links while in coordinator role returns 404 (blank `<main>`). Phase 1 exit criteria "All 5 key screens built" and "Role switching works" both need Coordinator screens to advance.

**Solution:**
1. Create `src/pages/CoordinatorPage.jsx` with 2 named exports (CoordinatorCases, CoordinatorUnmatched). File-local selectors `getCoordinatorCases` / `getCoordinatorUnmatched`, urgency-sort helper `sortBySlaUrgency` (Q2 (b): Overdue → Warning → On Track → Completed, tiebreak registed_date ASC), `sortUnmatched` (source group then date DESC), `countBySla`, and a file-local `SummaryHeader` duplicated from DoctorPage (extraction to shared component deferred to Task 7 per three-strikes rule).
2. CoordinatorCases renders 36 cases sorted by urgency with Thai summary subtitle "รวม N · เกินกำหนด X · เตือน Y · ตรงเวลา Z · เสร็จสิ้น W"; reuses CasesTable with showDoctorColumn default true.
3. CoordinatorUnmatched renders 4 cases sorted by source group with MOR/PCC breakdown subtitle; reuses CasesTable with showUnmatchedSourceColumn.
4. Update `src/App.jsx` — add `/coordinator/cases` and `/coordinator/unmatched` routes inside the AppLayout layout route. No IndexRedirect changes.
5. Update `src/components/DemoRoleBanner.jsx` per Q3 (a): add `useNavigate` + `getRoleLanding` and navigate to the new role's landing when a role pill is clicked, so switching roles auto-lands on the right screen (fixes Task 5 quirk where switching only updated auth state, not URL).
6. Verify: build / lint / dev server smoke test (role-switch to coordinator via banner now auto-navigates, sidebar shows 2 coordinator links, clicking renders 36 sorted cases and 4 unmatched, Overdue cases at top).
7. Update `apps/xray-system/PLAN.md` — tick Task 6; update "All 5 key screens built" annotation 2/5 → 3/5. Role switching exit criterion remains unticked (Finance routes still 404).
8. Update MVP-BOARD.md per standard closure.

**Rabbit Holes:**
- No interactive filter UI (Q1 (c) summary + sort sufficient).
- No touching DoctorPage, CasesTable, SLABadge, or mocks/cases.js.
- No SummaryHeader extraction — file-local copy; Task 7 call.
- No selectors in mocks/cases.js — file-local.
- No StatusBadge / A/S/R/V.
- No export/print/CSV/PDF.
- No coordinator write actions.
- No new dependencies.
- No new @theme tokens.
- No AppLayout changes.
- No date libraries.
- No mobile responsive work.

**No-Gos:**
- No Finance screens, Payment Modal, Payment History.
- No backend, real auth, tests, Storybook, TypeScript.
- No new npm dependencies.
- No new @theme tokens.
- No changes to Task 5 files except `src/components/DemoRoleBanner.jsx` (Q3 (a) one-handler change).
- No changes to mock data.
- No CI/CD, Docker changes.
- No edits outside `apps/xray-system/frontend/src/{App.jsx, pages/CoordinatorPage.jsx (new), components/DemoRoleBanner.jsx (Q3)}`, `apps/xray-system/PLAN.md`, `MVP-BOARD.md`.

### Done
- [x] Task 5: Login page + Doctor screens (To-Do / Verified / Unmatched) with shared CasesTable + SLABadge [PAIR][IMP] | [xray-system] | 2026-04-10 | First Phase 1 screens — Login + 3 Doctor tabs with reusable CasesTable and Thai SLA badge pills (ตรงเวลา/เตือน/เกินกำหนด/เสร็จสิ้น); ticks the "SLA badges render correctly across statuses" exit criterion, the first exit criterion met in Phase 1
- [x] Task 4: Mock data, AuthContext, and shared layout chrome (Sidebar + demo role switcher) [PAIR][IMP] | [xray-system] | 2026-04-10 | Foundation pieces (40-case mock fixture, AuthContext with localStorage role persistence, role-aware Sidebar, amber DEMO MODE banner) so Phase 1 screen tasks 5–8 can drop content into a verified layout slot
- [x] Task 3: Generate design system and apply Tailwind theme tokens [PAIR][IMP] | [xray-system] | 2026-04-10 | Lock sky-blue + amber palette and IBM Plex Sans Thai (Latin+Thai) into Tailwind v4 @theme as semantic tokens so all Phase 1 screens consume one design vocabulary
- [x] Task 2: Scaffold Phase 1 frontend project [PAIR][IMP] | [xray-system] | 2026-04-10 | Stand up Vite + React 19 + Tailwind v4 + Router foundation so Phase 1 design system, mock data, and demo screens have a verified place to land
- [x] Task 1: Save CUSDC X-Ray System Project Specification [ME][IMP] | [xray-system] | 2026-04-10 | Saved full project blueprint v1.0 to docs/research/cusdc-xray-spec-v1.md covering business logic, 5 screens, 3 roles, database schema, API endpoints, payment integrity, and observability design. Source of truth for all Phase 1 and Phase 2 work.

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
