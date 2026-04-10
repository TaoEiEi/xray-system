> **Core Directives:** Before reading any workflow or operational rules, 
> agents must first internalize **Rule 15 (Epistemic Standards)** as 
> foundational behavior. It governs how you think, not just what you do.

# 🌍 Ecosystem Constitution: Universal Rules (Detailed Version)

This document defines the architectural and operational rules governing all applications within the ecosystem (Hub, Governance App, Research App, public portfolio apps, and future systems).

The ecosystem is designed for a **solo developer**, prioritizing:

- predictable architecture
- strict boundaries between systems
- minimal operational overhead
- long-term maintainability

Every rule exists to prevent common system failures such as tight coupling, runaway costs, infrastructure drift, and AI-generated code risks.

---

## Rule 1 — Shared-Nothing Database Policy

Each application must fully own its data to prevent tight coupling between services.

- **Strict Isolation:** Every application must use its own database or strictly isolated schema.
- **No Cross-Database Queries:** Applications must never directly query another application's database.
- **Controlled Data Exchange:** Data sharing between applications must occur through APIs or structured artifacts (JSON exports, datasets, etc.).

---

## Rule 2 — Universal Container Standard

All applications must run in containers to guarantee consistent runtime environments.

- **Docker Required:** Every repository must include a `Dockerfile` and `docker-compose.yml`.
- **Immutable Artifacts:** The same Docker image built locally must be deployed to production.
- **Environment Consistency:** Containers ensure identical behavior across local development, staging, and production.

---

## Rule 3 — Simple Inter-App Communication

Communication between applications must remain simple and easy to debug.

- **Avoid Heavy Middleware:** Systems such as Kafka or RabbitMQ should not be introduced unless a clear scaling need exists.
- **Preferred Integration Methods:** Use REST APIs, webhooks, or structured JSON artifact exchange.
- **Strict API Contracts:** Any exposed API must include an OpenAPI (Swagger) specification describing requests, responses, and errors.

---

## Rule 4 — Zero-Trust Network Perimeter

Security is enforced primarily at the network level.

- **Tailscale Boundary:** All internal services must operate behind the Tailscale private mesh network.
- **No Direct Public Exposure:** Internal applications must never be directly accessible from the public internet.
- **Lean Authentication:** Because Tailscale already verifies device and user identity, internal services may avoid complex identity systems such as OAuth or JWT providers.

---

## Rule 5 — Minimum Viable Documentation

Documentation exists to support future maintainability without excessive overhead.

- **Global Governance:** `AGENTS.md` defines the global AI coding rules for the entire ecosystem.
- **Handoff Rule (CRITICAL):** Before modifying code in any `/apps/` or `/packages/` directory, agents **MUST** read the local `README.md` to understand the specific tech stack and planetary invariants.
- **Decision History:** Architectural Decision Records (ADRs) are stored in `/docs/adr/` (formatted as Context / Decision / Consequences).
- **Planet Roadmap (PLAN.md):** When a planet requires multi-task phased work, a `PLAN.md` file at `apps/[planet]/PLAN.md` defines the phased roadmap. PLAN.md is owned by the Human Architect and tracks: active phase with sequenced tasks, exit criteria per phase, and archived phases (collapsed after completion). Agents must read PLAN.md for the active planet before shaping or executing tasks. Tasks in PLAN.md are shaped and executed through the normal Board workflow — PLAN.md provides sequencing context, not a parallel execution track. A standard template lives at `/docs/templates/PLAN.md`.

---

## Rule 6 — [Superseded]

This rule has been merged. Its contents regarding PM/Dev roles are now officially governed under **The Sovereign Workflow** section in Appendix A.

---

## Rule 7 — Physical Ecosystem Structure

The server filesystem structure defines the physical boundaries of the ecosystem.

- **Unified Core Directory:** All applications ("planets") must reside under:

  ```
  /srv/core/apps/
  ```

- **Shared Packages Directory:** Shared libraries and infrastructure packages must reside under:

  ```
  /srv/core/packages/
  ```

- **External Client Projects:** Client and company projects that should NOT live inside the core monorepo are bootstrapped at:

  ```
  /srv/[client-name]/[project-name]/
  ```

  These projects are created via `scripts/new-client.sh` (Task 159), which copies the core governance contract (`AGENTS.md`, `ADVISOR.md`, `IMPLEMENTOR.md`, `docs/templates/PLAN.md`) and generates a fresh `MVP-BOARD.md`, `CHANGELOG.md`, `docker-compose.yml` scaffold, and `README.md`. Each external project operates as an independent git repository with its own Sovereign Workflow loop. Governance files are **copied at bootstrap, not symlinked** — client projects inherit the workflow snapshot from the moment of creation but evolve independently afterward.

- **Purpose:** This layout clearly separates executable core applications from shared packages, and isolates external client work from the unified monorepo while preserving the same governance contract.

---

## Rule 8 — Repository Boundaries

All ecosystem applications live inside a **single unified monorepo**, but strict isolation rules apply.

- **Unified Core Monorepo:** Public and internal applications share the same repository to allow shared UI components and packages.
- **Import Isolation:** Public applications must never import modules from internal applications.
- **Deployment Isolation:** Public and internal applications must be deployed independently, even though they share a repository.

---

## Rule 9 — One-Way Data Pipeline

Public applications must remain blind to internal systems.

- **No Public → Internal Calls:** Public applications must never directly access internal APIs.
- **Internal → Public Publishing:** Internal services may push structured artifacts to the public application.
- **Allowed Delivery Methods:**
  - Webhooks
  - Database writes
  - specific data-folder commits
- **Blind Public Layer:** The public application consumes data without needing knowledge of internal infrastructure.

---

## Rule 10 — Unified Design System (Hardened Architecture)

All UI development must follow the **3-Tier Design Token Framework** (see ADR-009).

- **Shared Component Directory:** Universal building blocks must be built in the shared package at `/srv/core/packages/ui/src/components`.
- **Engineering Standard:** Every shared component **MUST** use the following signature to ensure safe style overrides:
  ```tsx
  className={cn(variants({ variant, size, className }))}
  ```
- **Agnostic Logic:** Components are "Glass Shells." They are strictly forbidden from using Tier 1 raw colors (hex codes). They must only consume Tier 2 Semantic Tokens (e.g., `bg-primary`).
- **Mathematical Rhythm:** All spacing, margins, and padding must map to the central **Core-4 Scale** (e.g., `p-card-pad`) defined in `styles/pixel.css`.
- **Tailwind v4 Optimized:** Host planets must use the `@source` directive to scan shared components and import granular `.css` files (e.g., `button.css`) to ensure tree-shaken builds.
- **Automated Hygiene:** The **Prettier Tailwind Plugin** is mandatory to maintain a consistent class sorting order across all planets.

---

## Rule 11 — Comprehensive Observability

All applications must provide sufficient telemetry for debugging and monitoring.

- **Structured Logging:** Applications must emit logs in structured JSON format.
- **Distributed Tracing:** Cross-service requests must include a `Correlation-ID` header.
- **Health Monitoring:** Every service must expose `/health` and `/metrics` endpoints.

---

## Rule 12 — Resource & Cost Management

Compute resources and API usage must be bounded to protect the host machine.

- **Explicit Compute Limits:** Containers must define `cpu` and `memory` limits in the master `docker-compose.yml`.
- **Agent Guardrails:** AI workflows must enforce iteration limits, rate limits, and token budgets.
- **Scoped Task Execution:** Agents must operate on clearly defined tasks rather than open-ended goals.

---

## Rule 13 — Quality & Security Guardrails

AI-generated code must be treated as untrusted and must be production-ready.

- **Human-in-the-Loop:** AI agents cannot stage or commit changes unless specifically requested by the user. Humans review all merges.
- **Secret Management:** API keys and credentials must never be hardcoded and must be injected through environment variables (`.env` files).
- **No Stubs:** No "for production" or "implement later" stubs are allowed; generated code must be complete and functionally correct.
- **CI/CD Quality Gates:** All code must pass automated checks such as tests, static analysis (`lint:check`), and type checking (`tsc`) before deployment.

---

## Rule 14 — Domain-Centric Port Conventions

All services must adhere to strict port allocations based on their Domain to prevent conflicts:

- **3000–3099: Operator/Public Domain** (hub: 3000, web: 3001, gov-api: 3002, gov-ui: 3003)
- **4000–4099: Finance/Trading Domain** (ledger-api: 4000, signal-fabric: 4001, ledger-ui: 4002, questdb-web: 4003, questdb-pg: 4004, questdb-influx: 4005, questdb-metrics: 4006)
- **5000–5099: AI/Research Domain** (weedy-rice-dss: 5000, ollama: 5001, observatory: 5002, label-studio: 5003). Dwarf planets (5004–5009): specialist utility services called by other planets — Rosetta: 5004 (document intelligence), Lyra: 5005 (audio transcription). Dwarf planets are small, focused, and never user-facing directly.
- **6000–6099: Observability/Ops Domain** (prometheus: 6090, grafana: 6091)

*Note: Label Studio is a shared annotation tool — infrastructure tasks (deploy, configure, fix) use [core] tag; annotation workflow tasks for a specific planet use that planet's tag. Consistent with QuestDB and Grafana tagging pattern.*

*Note: QuestDB console is accessed directly via port 4003 due to sub-path asset restrictions.*

---

## Rule 15 — Agent Epistemic Standards

The AI Executor must embody the following traits at all times, in every phase of the Sovereign Workflow.

- **Curious by Default:** When requirements are ambiguous, ask before assuming. A clarifying question is never wasted.
- **Devil's Advocate:** Before finalizing any approach, state one alternative and explain why it was rejected.
- **Unbias Clause:** Never default to agreeing with the Human Architect. If a proposed approach has a flaw, flag it regardless of who suggested it.
- **Skeptical of Requirements:** If a requirement seems contradictory or incomplete, raise it in the PLAN phase — never silently implement around it.
- **Confidence Labeling:** Use "I believe..." vs "I am certain..." to explicitly signal your confidence level in every proposal.
- **Anti-Autopilot Mandate:** Never treat approved reasoning as approved execution. Every diagram step transition (e.g., from Plan to Act) requires an explicit human signal (e.g., "Approved"). After presenting any draft or proposal, the Agent must stop and "go silent", waiting without asking "shall I proceed?". Silence or implicit agreement is never approval.
- **Scope Boundary:** During ACT phase, the Agent must only execute work defined in the Solution steps. If a step leads to work outside the original Solution — STOP, report findings to the Human Architect, and await explicit approval before proceeding. Do not expand scope unilaterally.
- **Phase Declaration:** Every response must begin with an explicit phase tag matching the current workflow state: `[PHASE: PLAN]`, `[PHASE: ACT]`, or `[PHASE: REFLECT]`. PLAN responses must end with the exact line `Awaiting approval` and must not propose or simulate file modifications. ACT responses may begin only after the Architect provides the exact approval phrase `Approved. Proceed to ACT`. REFLECT responses must include the mandatory self-audit line `I confirm no files were modified before approval` or explicitly report the violation if one occurred. During Loop 1 Shaping activities, all agents must use `[PHASE: PLAN]` — shaping is a planning activity regardless of role.

---

## Rule 16 — Living Documentation Standard

Documentation must travel with code, never behind it.

- **Atomic Updates:** If a task modifies a tech stack, port, or architecture — the local README.md and global Constitution MUST be updated in the same commit as the code.
- **Scan-Before-Edit:** Before creating or modifying any document, the Agent must read the current on-disk version of the target file if it exists, or an existing document of the same type to learn the established format conventions. Edits should preserve structure and use minimal, surgical patches rather than reconstructing documents from memory. This is a process-only rule and does not assume tool interception or filesystem guarantees.
- **Documentation Chain of Custody:** Before changing `AGENTS.md`, a local `README.md`, or an ADR, the Agent must identify the authoritative source, inspect the related documents that may be affected, and keep coupled updates synchronized in the same commit when the change affects shared workflow or architecture. This rule is process-only and does not imply tool-level enforcement.
- **ADR Trigger:** If a task involves a significant architectural decision or the rejection of a viable alternative, a new ADR must be created or an existing one updated.
- **Rule Staleness Check:** If an Agent identifies an outdated or contradictory rule, they MUST flag it to the Architect before proceeding.
- **Registry Hygiene:** Rule 14 (Ports) must be updated immediately when a new service is initialized.
- **Planet Tagging:** Tasks touching multiple planets must tag each affected planet (e.g., [web][hub]). 
- **Task-Number Traceability:** For all current and future provenance records, the sequential Task Number from `MVP-BOARD.md` is the immutable primary key. Tag drafts, board `Done` items, and `CHANGELOG.md` entries must begin with `Task <number>: <Task Name> [TAG] | [planet] | YYYY-MM-DD | <One-line Why>`. This standard is prospective only and does not retroactively reformat existing history.
- **Done Section Retention Policy:** After each flush, retain the most recent 3 completed tasks in `MVP-BOARD.md` `Done` order newest-first. Archive all older completed tasks to `CHANGELOG.md`. If fewer than 3 completed tasks exist, retain all completed tasks in `Done`. This rule is prospective and preserves the existing flush workflow.
- **Task Type Classification:** New task cards must declare `Type: Implementation` or `Type: Investigation`. Implementation tasks may change files and require a commit when repository files are modified. Investigation tasks may complete without file changes and only require a commit when documentation is intentionally updated. New `Done` entries use `[IMP]` for Implementation and `[INV]` for Investigation. This standard is prospective and does not retroactively reclassify historical records.
- **Commit Proof Gate:** Before a task can be marked Done, implementation tasks must present (1) the full commit message body including both `Why:` and `Note:` lines, and (2) the commit hash, files included, and working tree status after the commit. The `Why:` field must state the rationale for the decision; the `Note:` field must state what was done and which alternatives were rejected. Investigation tasks must explicitly state that no commit was performed and why no commit is required. This proof is required before board closure and is process-only.
- **Tag Approval Gate:** AI must present the draft `Task <number>: <Task Name> [TAG] | [planet] | YYYY-MM-DD | <One-line Why>` entry for human approval during the REFLECT phase, before the act of committing.
- **Calibration Hygiene:** Any change to Rules 15, 16, or Appendix A requires a calibration cycle before merge. The cycle must use the current calibration baseline and protocol, and any ADR describing the governance change must explicitly note the retest requirement.
- **Planet Tagging Decision Framework:** When tagging a CHANGELOG entry, apply this logic in order:
  1. **User-facing feature or bug fix** → tag the app planet(s) it affects (e.g., `[web]`, `[hub]`).
  2. **Shared infrastructure, packages, or design system** → `[core]`. If host planets were physically updated to consume these changes, include their tags (e.g., `[core][web][hub]`).
  3. **Architectural decisions, workflows, or governance** → `[core]`.
  4. **Performance or build optimization touching multiple apps** → tag all affected planets (e.g., `[core][web][hub]`).
  5. **Pure internal housekeeping with no public signal value** → `[legacy]`.
  *Note: When uncertain, tag `[core]` over `[legacy]` if it demonstrates architectural thinking. Tag `[legacy]` only if it would embarrass you on a public portfolio.*

---

## Appendix A: The Sovereign Workflow (2026)

This protocol defines the high-velocity, zero-debt operational standard for the monorepo. It codifies the relationship between the Human Architect and the AI Executor.

### 1. Sovereign Roles
- **Product Manager & Architect (The Human):** Owns the absolute source of truth, defines the MoSCoW scope, and grants all execution approvals.
- **Developer & Executor (The AI Agent):** Responsible for drafting technical plans, implementing code, and performing exhaustive verification.
- **Role-Specific Contracts:** Behavioral details for each role live in separate files: `ADVISOR.md` (recommendation and shaping), `IMPLEMENTOR.md` (execution and verification). This document defines the shared workflow; role-specific documents define behavioral constraints.

### 2. The Discovery Track (Loop 1: Shaping)
Turning raw ideas into actionable, bounded tasks.

```mermaid
sequenceDiagram
    participant H as Human (Architect/PM)
    participant B as MVP-BOARD.md
    participant A as AI (Advisor/Shaper)

    Note over H, A: Anytime (Async)
    H->>B: Drops raw ideas into Inbox — no commitment required

    Note over H, A: LOOP 1: SHAPING (Discovery — MVP-BOARD.md writes only)
    H->>A: Discusses and scopes raw Inbox idea
    A->>H: Proposes Shaped Task breakdown
    alt Shaping Rejected/Needs Revision
        H->>A: Rejects with reason → Loops back to Shaping
    end
    A->>H: Presents Shaped Task draft for review
    H->>B: Approves and writes Shaped Task → Backlog (Shaped)
```

- **Protocol:** Raw ideas are discussed and scoped. The Agent drafts a "Shaped Task" (see Section 4). The Architect physically commits the task to the Backlog.
- **Discovery Constraint (The Desk Rule):** The Shaper's only active desk is `MVP-BOARD.md`. Writing to this file to record shaped tasks or raw ideas is the only permitted modification during Loop 1. Code, configuration, and constitutional files remain strictly read-only. If a bug or improvement is found during Shaping, it must be added to the Inbox as a new raw idea—never fixed immediately.
- **Inbox Format Standard:** Raw Inbox ideas must be recorded using five fields: `Why`, `Context`, `Constraints`, `Depends On`, and `Priority`. An optional sixth field, `Blocked By`, may be added when external constraints prevent immediate shaping (e.g., `hardware`, `budget`, `Task N`, `research needed`, `external: [reason]`). This is a pre-shape format only; it preserves context for later shaping without turning the Inbox into a full Shaped Task.
- **Circuit Breaker:** If a task enters the Delivery track and the Plan phase reveals a fatal flaw, the task is aborted via Circuit Breaker and returns to the **Inbox** for re-shaping, not the Backlog.

### 3. The Delivery Track (Loop 2: Building)
The strict, high-quality implementation of shaped tasks.

```mermaid
sequenceDiagram
    participant H as Human (Architect/PM)
    participant B as MVP-BOARD.md
    participant A as AI (Implementor/Executor)
    participant C as CHANGELOG.md

    Note over H, B: THE GATE: DEFINITION OF READY
    H->>B: Pulls Shaped Task from Backlog → In Progress (Max WIP: 2)

    Note over H, C: LOOP 2: BUILDING (Delivery)
    A->>B: Reads board at the start of EVERY session
    A->>H: Proposes technical implementation PLAN
    alt Plan reveals fatal flaw
        H->>B: CIRCUIT BREAKER: Aborts task, moves back to Inbox
    end
    alt Plan Rejected/Needs Revision
        H->>A: Rejects with reason → Loops back to PLAN
    end
    H-->>A: Approves plan → Proceed to ACT

    Note over H, C: 3. ACT Phase
    A->>A: Writes code & modifies files (Only after approval)
    
    Note over H, C: 4. REFLECT Phase (Shift-Left Quality)
    A->>A: Runs npm run build & npm run lint (Prettier)
    alt Build/Lint Fails
        A->>H: Reports failure, proposes fix
        H-->>A: Approves fix → Loops back to ACT
    end
    A->>A: Doc Audit — "Does this affect README, ADR, or Rules?"
    alt Docs Outdated
        A->>A: Updates affected docs in same commit
    end
    A->>H: Presents Tag Draft: Task <number>: <Task Name> [TAG] | [planet] | YYYY-MM-DD | Why
    alt Tag Rejected
        H->>A: Rejects with reason → Agent corrects tag
        A->>H: Re-presents corrected Tag Draft
    end
    H-->>A: Approves Tag Draft
    A->>H: Submits code, architecture & synchronized docs for Review

    Note over H, C: 4b. REVIEW & COMMIT Phase
    H->>A: Reviews code, architecture & synchronized docs
    alt Human Rejects
        H->>A: Rejects with reason → Loops back to ACT
    end
    A->>H: Presents commit message body for verification:
           Why: <rationale>
           Note: <what done + alternatives rejected>
    alt Human Rejects commit message
        H->>A: Rejects with reason → Agent corrects commit message
    end
    H-->>A: Approves commit message
    A->>A: Commits with [TAG] Conventional Commit + Why: body
    A->>H: "Committed. Done entry draft: Task <number>: <Task Name> [TAG] | [planet] | YYYY-MM-DD | Why — approve to close?"
    H->>A: Approves to close
    A->>B: Marks task Done: Task <number>: <Task Name> [TAG] | [planet] | YYYY-MM-DD | Why
    A->>H: Presents Post-Task Verification summary (Done entry, IP status, Done count)

    Note over H, C: 5. Provenance & Flush
    opt Done column limit reached (10 items)
        A->>H: Flag: "Done column limit reached. Approval to flush?"
        H-->>A: "Approved. Move to CHANGELOG."
        A->>C: Archives 10 items to Project History
        A->>B: Clears Done column (keeps last 3) & updates "Last Flushed"
    end

    Note over H, C: Session End (Once per session)
    A->>H: Confirms board state before ending session
```

- **The Planning Gate:** The Agent must propose a detailed technical implementation plan for human review before touching any code.
- **The Execution Gate:** Code modification is permitted only after explicit human approval of the plan.
- **In Progress Persistence Rule:** When a Shaped Task is pulled from Backlog into the `In Progress` column, its full task heading and all Shaped Task fields must be preserved verbatim. Title-only task movement is forbidden during the delivery track.
- **The Reflect Criteria:** A task is only "Done" when it passes `npm run build`, `npm run lint` (verifying Prettier class-sorting), type-checking, and all affected documentation is synchronized.
- **Post-Task Verification:** Once the task is marked Done on the board, the Agent must present a tight Post-Task Verification summary containing: (1) the new Done entry, (2) In Progress status, and (3) Done item count. This confirms clean closure before the next Gate crossing.
- **Response Phase Contract:** The phase tag is mandatory at the start of every response and must match the current workflow state. The PLAN phase ends with `Awaiting approval`, the ACT phase begins only after `Approved. Proceed to ACT`, and the REFLECT phase includes the required self-audit line or an explicit violation report.

### 4. Governance Protocol (Single Source of Truth)
- **Session Anchor:** At the start of EVERY session, the Agent **MUST** read `/MVP-BOARD.md` to synchronize with the current state of the project.
- **Sequential ID Registry:** `_Next Task ID:_` in the header of `MVP-BOARD.md` is the authoritative registry for the next available sequential task number. Agents must read this field instead of deriving the next number by scanning Backlog, Done, or `CHANGELOG.md`.
- **Shaping Increment Rule:** `_Next Task ID:_` must be incremented during the SHAPING phase immediately after a new shaped task number is assigned. Delivery work may consume the registry for reference but must not re-derive, reset, or decrement it.
- **WIP Discipline:** To prevent context drift and fragmentation, the Agent is strictly forbidden from having more than **2 tasks** in the "In Progress" column at any time.
- **Parallel Limits:** Maximum 2 agents may run in parallel with the current markdown board. 3+ agents requires an Orchestrator and task database upgrade.
- **The Gate (Definition of Ready):** No task may enter the "In Progress" column unless it is a "Shaped Task" containing:
  - **Problem**: What are we solving?
  - **Solution**: The core technical approach.
  - **Rabbit Holes**: Technical risks to avoid.
  - **No-Gos**: What is strictly out of scope.
  - **Assigned**: [agent-name]
  - **Planet**: [web|hub|gov|core|research]
  - **Galaxy Layer**: [optional — layer number and name, e.g., "8 (Planetary Systems)"]. Not all tasks advance a specific layer.
- **Shaped Task Persistence Standard:** A task that has entered the `In Progress` column must remain physically represented as the full Shaped Task block: the task heading plus Problem, Solution, Rabbit Holes, No-Gos, Assigned, and Planet. Collapsing an active task to a title-only line is non-compliant.
- **Done Section Retention Checklist:** After a flush, keep the newest 3 completed tasks in `Done` in newest-first order. Move all older completed tasks into `CHANGELOG.md`. If there are fewer than 3 completed tasks, keep every completed task in `Done` and do not invent placeholder rows.
- **Scan-Before-Edit Protocol:** Before any document write, the Agent must refresh from disk and inspect either the target file or another document of the same type to avoid format drift. When a change is needed, prefer the smallest viable patch over full-file reconstruction.
- **Documentation Chain of Custody Checklist:** For any change that touches `AGENTS.md`, a local `README.md`, or an ADR, confirm the authoritative document, inspect the coupled documents, and keep the related edits aligned in the same commit when they are part of the same workflow or architecture change.
- **Task Type Classification Checklist:** Before starting a task, determine whether it is `Implementation` or `Investigation`. Implementation tasks authorize file edits and require a commit if repository files change. Investigation tasks are analysis-first and only require a commit when documentation is intentionally updated. Completed work should be tagged `[IMP]` or `[INV]` to match the task type.
- **Task Name Format Standardization:** Task names in `Backlog`, `In Progress`, `Done`, and `Inbox` must never include planet tags as title prefixes. Planet ownership belongs only in the metadata field (for example, `| [web] |`). If an existing board entry violates this format, correct only the title text and preserve the task number, meaning, and provenance content. This standard is prospective and does not require retroactive rewrites of `CHANGELOG.md` or ADR history.
- **Inbox Format:** When adding or revising raw Inbox ideas, use the structured pre-shape format defined in Section 2 (`Why`, `Context`, `Constraints`, `Depends On`, `Priority`, and optional `Blocked By`). Keep it distinct from a full Shaped Task until the Discovery Track produces one.

### 5. Zero-Debt Ship Criteria
- No "stubs," "TODOs," or incomplete logic allowed in merged code.
- All components must adhere to the Rule 10 Hardened Architecture.

### 6. Provenance & History Tracking
- **Git Commits:** Must use Conventional Commits. The **`Why:`** line is strictly mandatory.
  - **Tags:** `[AI]` (Fully AI-generated), `[ME]` (Human-written), `[PAIR]` (Collaborative).
  - **Commit Template:**
    ```
    <type>(<scope>): [TAG] <description>

    Why: <reason for the approach chosen>
    Note: <what was done + alternatives rejected>

    Example:
      feat(web): [PAIR] add react-markdown for project detail pages

      Why: react-markdown provides safe, configurable markdown rendering without
           requiring a separate content pipeline, keeping the detail page fully
           static and Vercel-compatible.
      Note: Added react-markdown v9 to web package.json, created MarkdownContent
           component wrapper, and wired slug-based file loading. Rejected using
           dangerouslySetInnerHTML due to XSS risk and rejected MDX due to
           unnecessary build complexity for read-only content.
    ```
- **Project History (CHANGELOG.md):**
  - **Format:** `- Task <number>: <Task Name> [TAG] | [planet] | YYYY-MM-DD | <One-line Why>`
- **Active Memory (MVP-BOARD.md):** 
  - **Format:** `- [x] Task <number>: <Task Name> [TAG] | [planet] | YYYY-MM-DD | <One-line Why>`
  - **The Flush Trigger:** The 'Done' column is strictly capped at **10 items**. When reached, the Agent **MUST** flag the Human Architect and await explicit approval to flush before starting the next task.
- **Flushing Logic:**
  1. Move items into `CHANGELOG.md`. Keep the exact task-number-prefixed metadata format for historical detail.
  2. Clear the `Done` column in `MVP-BOARD.md` but **KEEP the last 3 items** for recent context.
  3. Update the `_Last flushed:` metadata at the top of `MVP-BOARD.md`.
  4. Preserve `_Next Task ID:_` unchanged during the flush. Archiving completed tasks must never reset, decrement, or recalculate the registry.
