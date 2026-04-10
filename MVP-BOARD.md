# xray-system MVP Board
_Last flushed: 2026-04-10 | 0 items archived total_ | _Next Task ID: 2_

This board is the absolute **Single Source of Truth** for current development.
**WIP LIMIT: 2** (Strictly enforced)

---

## The Kanban

### Backlog (Shaped)

### In Progress

#### Task 1: Save CUSDC X-Ray System Project Specification
- **Problem:** The Architect has produced a v1 blueprint covering backend architecture, DB schemas (MOR/PCC merge + Payment_History/Audit_Log), payment integrity, observability, and business rules for the CUSDC X-Ray system. It must be archived inside the repo as the authoritative input that all Phase 1 (Executive Demo) and Phase 2 (Real Backend) shaping sessions can reference, before any delivery work begins.
- **Solution:**
  1. Create `docs/research/` directory.
  2. Write `docs/research/cusdc-xray-spec-v1.md` containing the v1 spec verbatim.
  3. Bump `_Next Task ID:_` 1 → 2.
  4. Add Task 1 to In Progress as full Shaped Task block.
  5. REFLECT — doc audit (no README/ADR/Rule changes triggered).
  6. Present commit message body for approval.
  7. Commit with `[ME]` provenance tag (human-authored content).
  8. Move Task 1 to Done with the Architect-provided entry.
  9. Post-Task Verification.
- **Rabbit Holes:**
  - Tempting to reformat or normalize the spec markdown — forbidden, verbatim only.
  - Tempting to start shaping downstream Phase 1 tasks from the spec — out of scope per Architect ("do not shape Phase 1 tasks yet").
  - Tempting to create an ADR for the FastAPI + React + MS SQL stack — deferred until Phase 2 ratification.
- **No-Gos:**
  - No edits to `AGENTS.md`, `README.md`, `IMPLEMENTOR.md`, `ADVISOR.md`, or `apps/xray-system/PLAN.md`.
  - No code in `apps/xray-system/`.
  - No backend/frontend scaffold (`requirements.txt`, `package.json`, etc.).
  - No additional tasks shaped beyond Task 1.
- **Assigned:** AI Implementor
- **Planet:** [xray-system]
- **Type:** Implementation

### Done

---

## Inbox (Raw Ideas)
- (Dump ideas, future feature requests, and shower thoughts here)
