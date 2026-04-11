# Project History

---
*This file serves as the long-term historical record. Items are moved here from MVP-BOARD.md after every 10 completed tasks, or at explicit phase-boundary milestones (approved by the Human Architect per Rule 16).*

## 2026-04-11 — Phase 1 Close Flush

Five foundation and early screen-building tasks archived from `MVP-BOARD.md` at Phase 1 close per Rule 16. The three most recent tasks (6, 7, 8) remain in the board's Done column for recent-context retention. This was a proactive flush at the Phase 1 milestone rather than a threshold-triggered flush — explicit Human Architect approval granted during Task 8 shaping (Q2 (a)).

- Task 5: Login page + Doctor screens (To-Do / Verified / Unmatched) with shared CasesTable + SLABadge [PAIR][IMP] | [xray-system] | 2026-04-10 | First Phase 1 screens — Login + 3 Doctor tabs with reusable CasesTable and Thai SLA badge pills (ตรงเวลา/เตือน/เกินกำหนด/เสร็จสิ้น); ticks the "SLA badges render correctly across statuses" exit criterion, the first exit criterion met in Phase 1
- Task 4: Mock data, AuthContext, and shared layout chrome (Sidebar + demo role switcher) [PAIR][IMP] | [xray-system] | 2026-04-10 | Foundation pieces (40-case mock fixture, AuthContext with localStorage role persistence, role-aware Sidebar, amber DEMO MODE banner) so Phase 1 screen tasks 5–8 can drop content into a verified layout slot
- Task 3: Generate design system and apply Tailwind theme tokens [PAIR][IMP] | [xray-system] | 2026-04-10 | Lock sky-blue + amber palette and IBM Plex Sans Thai (Latin+Thai) into Tailwind v4 @theme as semantic tokens so all Phase 1 screens consume one design vocabulary
- Task 2: Scaffold Phase 1 frontend project [PAIR][IMP] | [xray-system] | 2026-04-10 | Stand up Vite + React 19 + Tailwind v4 + Router foundation so Phase 1 design system, mock data, and demo screens have a verified place to land
- Task 1: Save CUSDC X-Ray System Project Specification [ME][IMP] | [xray-system] | 2026-04-10 | Saved full project blueprint v1.0 to docs/research/cusdc-xray-spec-v1.md covering business logic, 5 screens, 3 roles, database schema, API endpoints, payment integrity, and observability design. Source of truth for all Phase 1 and Phase 2 work.
