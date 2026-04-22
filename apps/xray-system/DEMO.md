# CUSDC X-Ray System — Phase 1 Executive Demo Script

**Duration:** ~12 minutes
**Audience:** CUSDC clinic executives
**Goal:** Win approval to proceed with Phase 2 (real backend connection)

---

## Pre-Demo Checklist

Before the meeting room fills up:

- [ ] `cd apps/xray-system/frontend && npm install` (once per environment)
- [ ] `npm run dev` — expect "Local: http://localhost:5173/" within ~2 seconds
- [ ] Open the browser at `http://localhost:5173/` — the first landing is งานที่รอ (Doctor To-Do)
- [ ] Verify the yellow "DEMO MODE — Phase 1 Executive Preview" banner is pinned at the top
- [ ] Verify the left sidebar shows the "CUSDC X-Ray" logo and the current user card
- [ ] Confirm the cases table is populated in the main content area

**If anything looks wrong, press F5 to reload.** Session state resets on refresh, which is intentional — you can run the payment flow multiple times during a single session.

---

## The Narrative (Read Before the Meeting)

CUSDC manages roughly 10 dentists who read X-rays across two legacy systems:

- **MOR** — the billing system (what was charged)
- **PCC** — the clinical system (what was verified)

Today, monthly payroll is calculated manually by cross-referencing spreadsheets. This creates three recurring problems:

1. **Missed verifications** — X-rays that never get marked verified slip through the cracks
2. **Double payments** — the same doctor billed twice for the same case
3. **Unmatched records** — MOR has it but PCC doesn't, or vice versa, and someone has to chase it down

The Phase 1 demo shows one web application that solves all three problems with mock data that mirrors realistic clinic workflow. In Phase 2 this same UI connects to the real MS SQL Server databases.

---

## Act 1 — The Dentist's View (2 minutes)

**Opening:** *"Let's start with a dentist logging in. This is Dr. Somchai Wongwattana opening the system in the morning."*

### Talking points
- **Point to the yellow banner.** "This yellow bar is DEMO MODE — it only exists in Phase 1 so we can switch roles during the demo without re-logging-in. In the real system, the dentist just logs in with their email."
- **Point to the sidebar.** "Logo at the top, role-aware navigation in the middle, current user card at the bottom. Notice the Thai labels — the UI is bilingual by design. IBM Plex Sans Thai handles both Latin and Thai script in one coherent typeface."
- **Point to the SLA badges in the table.** "Four status colors: green ปกติ (normal / on track), amber เตือน (warning), red ล่าช้า (late / overdue), and blue เสร็จสิ้น (completed). The clinic's SLA is 7 days from registration to verification."
- **Click ตรวจแล้ว (Verified) in the sidebar.** "These are cases Dr. Somchai has already verified — they're waiting for the payroll batch."
- **Click ไม่ตรงกัน (Unmatched) in the sidebar.** "One unmatched case for this doctor — the billing system has a charge but the clinical system has no matching verification. Dr. Somchai flags it for the coordinator to chase."

### Key numbers to say out loud
- 6 cases in the To-Do tab (DR001's own work)
- 6 verified cases (awaiting payroll)
- 1 unmatched case (needs coordinator attention)

---

## Act 2 — The Coordinator's View (2 minutes)

**Opening:** *"Now let's switch to the coordinator. The coordinator supervises workflow across all 10 dentists."*

### Talking points
- **Click "Coordinator" in the yellow banner.** "Watch the sidebar — now the coordinator sees all cases, not just one doctor's slice."
- **Point to the urgency sort.** "36 cases total, sorted with the oldest overdue case at the very top. The coordinator's job is to scan from the top and nudge dentists about problem cases before they get worse."
- **Point to the Doctor column.** "This column appears in the coordinator view but not the dentist view. Dentists see only their own work; coordinators see who owns what."
- **Scroll down to show the SLA breakdown** (via the summary subtitle): "4 overdue, 6 warning, 10 on track, 16 completed — the whole picture at a glance."
- **Click ไม่ตรงกัน (Unmatched).** "Four unmatched records across the whole clinic. Three are MOR-only (billed but not clinically verified) — those need the dentist to explain why. One is PCC-only (clinically verified but not billed) — that's a missed revenue item. Today this reconciliation lives in an Excel spreadsheet that someone emails around."

### Key numbers
- 36 matched cases across all doctors
- 4 overdue / 6 warning / 10 on-track / 16 completed
- 4 unmatched (3 MOR-only, 1 PCC-only)

---

## Act 3 — The Finance Story (5 minutes — the main act)

**Opening:** *"Finally, let's switch to finance. This is where the payroll reconciliation happens — the whole reason this system exists."*

### Payroll Preview
- **Click "Finance" in the yellow banner.** "You land on the Payroll Preview — the list of X-rays this billing cycle owes doctors for."
- **Point to the KPI row.** "8 records. ฿7,400 in total billing. ฿1,480 in doctor fees — that's 20 percent of the total, which is the agreed payroll rate."
- **Point to the Thai subtitle.** "รอบบิล 2026-04 — billing cycle April 2026. And the important note: 'รวมรายการที่ตกค้าง' — includes carry-forward records from earlier cycles."
- **Pause on the carry-forward concept.** "This is important. Three of these eight records were verified in March but didn't get paid last cycle — maybe the dentist was on leave, maybe the batch failed halfway through. The system automatically carries them forward to the next cycle. No one gets forgotten, no one gets double-paid."
- **Scroll the cases table.** "Mix of intra-oral (฿200 each), extra-oral (฿800 each), and CT scans (฿2,500 each). CT scans dominate the total — two CT scans alone account for ฿5,000 of the ฿7,400."

### The Payment Modal
- **Click the primary button ดำเนินการจ่ายเงิน (Execute Payment).** "Here's the heart of the system — the atomic batch payment."
- **Pause on the modal.** "The system asks: 'Confirm the payment for billing month 2026-04?' Notice the breakdown by doctor below the totals."
- **Point to the doctor breakdown.** "Dr. James Anderson: ฿660. ทพญ. นภาพร: ฿240. ทพ. สมชาย: ฿580. The finance officer can audit the per-doctor split before committing."
- **Click ยืนยัน (Confirm).** "Brief loading spinner — this is where Phase 2 runs the real SQL transaction. Phase 1 simulates it with 800 milliseconds of fake latency so the UX feels authentic."
- **On success.** "Done. The batch ID is generated, all eight records are marked paid atomically — either all eight save, or none save. There is no partial state. The UNIQUE constraint on match_key in the Payment_History table guarantees no record can ever be paid twice, even if two finance staff run payroll simultaneously."
- **Click ปิด (Close).** "Notice what happens — the Payroll Preview is now empty. The KPI cards are gone. These 8 records have atomically moved from 'unpaid' to 'paid'. The empty-state message confirms: จ่ายครบแล้วสำหรับรอบบิลนี้."

### Payment History
- **Click ประวัติการจ่าย (Payment History) in the sidebar.** "Every past batch is here. The one we just executed is at the top. Below it, last month's batch that was paid on April 5."
- **Point to the static batch row.** "March 2026 batch: ฿5,100 in billing, ฿1,020 in fees across 8 records. Paid by finance.test@chula.ac.th on 2026-04-05 at 14:23. Every batch is an audit record."
- **Point to the Batch ID column.** "Each batch has a unique ID generated at execution time. In Phase 2, this ID is also written to the Payment_Audit_Log table with the IP address of the finance operator's workstation."

### Key numbers to emphasize
- 8 unpaid records → ฿7,400 billing → **฿1,480 doctor fees**
- 5 current-month + 3 carry-forward
- Per-doctor: DR001 ฿580, DR002 ฿240, DR003 ฿660
- 2 batches in history after execution (new + March)

---

## Act 4 — What Phase 2 Adds (1 minute)

**Closing:** *"Everything you just saw runs on mock data in one React app. Phase 2 swaps the mock layer for real connections, and the UI does not change at all."*

### What Phase 2 brings:

- **Real MS SQL Server connection** to the MOR and PCC databases via ODBC Driver 17
- **Real authentication** — JWT tokens via `/api/auth/login`, bcrypt-hashed passwords in the App database
- **Real atomic transactions** — payment execution runs inside a single SQL transaction with automatic rollback on any failure (see `services/payment_service.py` in the spec)
- **CSV and PDF export** — `/api/export/csv` and `/api/export/pdf` for finance reports (finance role only)
- **Observability** — `/api/health` endpoint, rotating log files in `backend/logs/`, full payment audit trail in the `Payment_Audit_Log` table

**The UI does not change in Phase 2.** Every screen, every badge, every button stays the same. The `PaymentContext` provider swaps its internals for API calls — consumers don't notice.

---

## Known Session Behavior

- **Refresh resets state** — payment state lives in React memory, not `localStorage`. If you want to re-run the payment flow during the demo, just press F5.
- **Role switching is instant** — the yellow banner's role pills change identity AND navigate to the new role's landing page in one click (no separate "switch then navigate" step).
- **Logout goes to /login** — clicking ออกจากระบบ in the sidebar clears the demo user and routes to the Login screen. You can log back in with any of the three test accounts.
- **Login form accepts any password** — the Phase 1 mock validates only the email. Any string works in the password field.

---

## Backup Plan (If Something Breaks Live)

| Issue | Recovery |
|---|---|
| Dev server won't start | `cd apps/xray-system/frontend && npm install && npm run dev` |
| Blank page at `localhost:5173` | Hard refresh (Ctrl+Shift+R); check browser console for errors |
| Payment modal doesn't open | Refresh; switch role to Finance via the banner; verify `/finance/payroll` shows 8 records |
| Can't exit modal | Press ESC or click outside the modal body (overlay) |
| Demo banner missing | You're on `/login` — log in with any demo email |
| Session state stale between multiple rehearsals | Hard refresh (resets `runtimePaidKeys` and `runtimeBatches`) |

If the live demo fails completely, fall back to walk-throughs of these static artifacts:

1. `docs/research/cusdc-xray-spec-v1.md` — the authoritative spec, especially the Payment Integrity section
2. `apps/xray-system/design-system/MASTER.md` — the design system with Phase 1 Deviations
3. `MVP-BOARD.md` + `CHANGELOG.md` — the build discipline and task history that produced this demo

---

## Post-Demo Q&A Prep

**Likely executive questions and prepared answers:**

- **"Can doctors edit cases?"**
  No — doctors only verify. All case data comes from MOR (billing) and PCC (clinical), both read-only from this system's perspective. This prevents data corruption at the source.

- **"What if two finance staff run payroll simultaneously?"**
  The UNIQUE constraint on `match_key` in `Payment_History` prevents double-payment at the database level. The second attempt fails immediately with a clear error, and the failed batch is logged in `Payment_Audit_Log` for review.

- **"Can we see past payments?"**
  Yes — the Payment History tab. Every batch is audited by `batch_id`, billing month, record count, total amount, total fee, executed-at timestamp, and operator email.

- **"Can we export the payroll as CSV or PDF?"**
  Phase 2 adds `/api/export/csv` and `/api/export/pdf` endpoints (already specified). Finance role only. Phase 1 doesn't include export because we're validating the core workflow first.

- **"What about email alerts to doctors?"**
  Listed in Future Enhancements in the spec. Daily 07:00 email to each doctor with their pending + overdue list, via `smtplib` and the `@chula.ac.th` SMTP relay. Not in Phase 1 scope.

- **"How long does Phase 2 take?"**
  The first milestone is the FastAPI backend reading from MOR and PCC in read-only mode. That validates schema discovery and the 4-table JOIN logic (MOR_QUERY + PCC_QUERY + positional merge). Once reads are stable, the write path for Payment_History and Payment_Audit_Log is additive. Exact timeline depends on ODBC Driver availability on the clinic's Windows Server and the IT team's schedule.

- **"When can we start?"**
  Phase 2 begins after executive approval. The spec at `docs/research/cusdc-xray-spec-v1.md` is the immutable reference — no Phase 2 code has been written yet, but every decision in Phase 1 was made with Phase 2 in mind. The `PaymentContext` already has the exact API surface that Phase 2 will implement.

---

## Post-Demo Checklist (For the Presenter)

After the demo, before closing the laptop:

- [ ] Stop the dev server (Ctrl+C)
- [ ] Commit any feedback notes to a new file under `docs/feedback/YYYY-MM-DD-exec-demo.md`
- [ ] Update `MVP-BOARD.md` Inbox with any new requirements surfaced during Q&A
- [ ] Share the `DEMO.md` link with executives who want to re-run the walkthrough themselves

---

*This demo script is Phase-1-specific. Update it whenever the demo flow changes. Current version: 2026-04-11 (Task 8 close).*
