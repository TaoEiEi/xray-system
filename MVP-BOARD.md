# xray-system MVP Board
_Last flushed: 2026-04-10 | 0 items archived total_ | _Next Task ID: 5_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress

#### Task 4: Mock data fixtures, AuthContext, and shared layout chrome (Sidebar + demo role switcher)
**Type:** Implementation
**Assigned:** AI Implementor (Claude)
**Planet:** xray-system

**Problem:**
The frontend has no mock data, no auth/role context, no Sidebar, no role switcher, and no layout shell. Building any actual screen now would either hardcode all of these inside the screen file (tight coupling, duplication across screens) or block on building them inline. They are foundation infrastructure that all 5 screens depend on, so they belong in one foundation task built before any screen task.

**Solution:**
1. `src/mocks/users.js` — three mock users (doctor/coordinator/finance) with Thai names matching the spec test accounts.
2. `src/mocks/cases.js` — ~40 cases anchored to TODAY=2026-04-10. Distribution: 10 On Track / 6 Warning / 4 Overdue / 16 Completed (8 paid + 5 April-unpaid + 3 carry-forward) / 4 unmatched (3 MOR-only + 1 PCC-only). Categories: 20 intra_oral / 10 extra_oral / 6 ct_scan / 4 other. Doctors: DR001/DR002/DR003. Names: ~70% Thai / ~30% Latin. SLA + match_key + doctor_fee_20 derived.
3. `src/context/AuthContext.jsx` — `{ user, login(roleName), logout }` with localStorage persistence; default role = doctor (Q4); skips A/S/R/V status semantics (Q3 defer).
4. `npm install lucide-react` (Q1) as runtime dependency.
5. `src/components/Sidebar.jsx` — fixed-left chrome: logo + role-aware NavLinks (Thai labels) + user card with mock logout button. Uses lucide-react icons.
6. `src/components/DemoRoleBanner.jsx` — full-width amber top banner (Q2 (a)) with 3 role-pill buttons; calls auth.login(key) on click.
7. `src/components/AppLayout.jsx` — outer shell: DemoRoleBanner + Sidebar + `<main><Outlet/></main>`.
8. `src/App.jsx` — wrap with `<AuthProvider>`, mount `<AppLayout>` as layout route, enrich Placeholder to read mock cases + current user (richer smoke test).
9. Verify: build / lint / dev server smoke test (sidebar nav updates per role, role switcher cycles, localStorage persists, Thai patient name renders in IBM Plex Sans Thai).
10. Update `apps/xray-system/PLAN.md` Phase 1 task list with `- [x] Task 4: ...`.

**Rabbit Holes:**
- No screen pages (LoginPage, DoctorPage, CoordinatorPage, FinancePage) — Task 5+.
- No data-display components (CasesTable, SLABadge, StatusBadge, UnmatchedTable, PaymentModal).
- No selector functions in mocks/cases.js — each screen task adds its own.
- No axios / API client.
- No TypeScript.
- No state management library.
- No new design tokens — consume Task 3 tokens only.
- No emoji icons; lucide-react only.
- No hardcoded hex colors in components — semantic tokens only.
- No tailwind.config.js.
- No edits outside the listed files.

**No-Gos:**
- No screen pages or data-display components.
- No real auth, JWT, password, bcrypt, login form.
- No backend, FastAPI, ODBC, MS SQL Server.
- No tests (Vitest, Jest, RTL).
- No Storybook, Chromatic.
- No TypeScript / tsconfig.
- No new state libraries.
- No new design tokens beyond Task 3.
- No CI/CD, Docker changes.
- No tailwind.config.js.
- No edits outside `apps/xray-system/frontend/src/{App.jsx, mocks/, context/, components/}`, `apps/xray-system/frontend/package.json` + `package-lock.json` (lucide-react only), `apps/xray-system/PLAN.md`, `MVP-BOARD.md`.

### Done
- [x] Task 3: Generate design system and apply Tailwind theme tokens [PAIR][IMP] | [xray-system] | 2026-04-10 | Lock sky-blue + amber palette and IBM Plex Sans Thai (Latin+Thai) into Tailwind v4 @theme as semantic tokens so all Phase 1 screens consume one design vocabulary
- [x] Task 2: Scaffold Phase 1 frontend project [PAIR][IMP] | [xray-system] | 2026-04-10 | Stand up Vite + React 19 + Tailwind v4 + Router foundation so Phase 1 design system, mock data, and demo screens have a verified place to land
- [x] Task 1: Save CUSDC X-Ray System Project Specification [ME][IMP] | [xray-system] | 2026-04-10 | Saved full project blueprint v1.0 to docs/research/cusdc-xray-spec-v1.md covering business logic, 5 screens, 3 roles, database schema, API endpoints, payment integrity, and observability design. Source of truth for all Phase 1 and Phase 2 work.

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
