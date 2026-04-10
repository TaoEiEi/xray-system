# xray-system MVP Board
_Last flushed: 2026-04-10 | 0 items archived total_ | _Next Task ID: 3_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress

#### Task 2: Scaffold Phase 1 frontend project
**Type:** Implementation
**Assigned:** AI Implementor (Claude)
**Planet:** xray-system

**Problem:**
Phase 1 cannot start UI work because there is no frontend project. Without a verified, runnable Vite + React + Tailwind + Router scaffold, every subsequent task (design system, mock data, screens, role switcher) has nowhere to land.

**Solution:**
1. Create Vite React project at `apps/xray-system/frontend/` using the React template.
2. Install runtime dependencies: `react-router-dom`.
3. Install dev dependencies and initialize Tailwind v4: `tailwindcss`, `@tailwindcss/vite`, plus the `@tailwindcss/vite` plugin in `vite.config.js`.
4. Create a minimal `src/App.jsx` with `BrowserRouter` and a single `/` route that renders a placeholder `<h1>` reading `CUSDC X-Ray System — Phase 1 Executive Demo`. The placeholder must use one Tailwind utility class (e.g., `text-2xl`) to prove Tailwind compiles.
5. Ensure `apps/xray-system/frontend/.gitignore` covers `node_modules/`, `dist/`, `.env`, `.env.local`.
6. Verify `npm run dev` starts the dev server, the placeholder route renders at `http://localhost:5173/`, and `npm run build` produces a clean production bundle.
7. Verify `npm run lint` passes (Vite default ESLint config).

**Rabbit Holes:**
- Do not install `shadcn/ui` yet — Task 3 design system output decides this.
- Do not configure any custom Tailwind theme tokens — defaults only; Task 3 overwrites.
- Do not scaffold `backend/` — Phase 2 work.
- Do not create page or component files — later screen tasks.
- Do not wire any API client — Phase 1 is fully mocked.
- Do not import from `/srv/core/packages/ui` — this is an external client project under `/srv/cusdc/` (Rule 7 boundary).
- Do not use `npm install -g` — all installs local to `apps/xray-system/frontend/`.

**No-Gos:**
- No backend, FastAPI, database, `.env` setup.
- No authentication, JWT, or login form.
- No mock data fixtures.
- No real screens beyond the placeholder route.
- No role switcher UI.
- No design system tokens, palette, or font decisions.
- No CI/CD configuration.
- No Docker/docker-compose changes.

### Done
- [x] Task 1: Save CUSDC X-Ray System Project Specification [ME][IMP] | [xray-system] | 2026-04-10 | Saved full project blueprint v1.0 to docs/research/cusdc-xray-spec-v1.md covering business logic, 5 screens, 3 roles, database schema, API endpoints, payment integrity, and observability design. Source of truth for all Phase 1 and Phase 2 work.

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
