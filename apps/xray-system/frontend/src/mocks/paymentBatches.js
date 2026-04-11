// Static historical payment batch fixture. Represents the spec's
// Payment_Audit_Log table shape for Phase 1 demo purposes.
//
// The single static batch here corresponds to the 8 cases in
// src/mocks/cases.js that have is_paid=true and billing_month='2026-03'
// (HN001021-HN001028). The match_keys_snapshot array matches the
// match_key format used in cases.js:
//   {registed_date}_{doctor_xray_code}_{hn}_{pricing_code}
//
// Totals are computed from the cases.js fixture:
//   intra_oral @ 200 × 5 + extra_oral @ 800 × 2 + ct_scan @ 2500 × 1
//     = 1000 + 1600 + 2500 = 5100 total_amount
//     × 0.20 = 1020 total_fee
//
// Phase 2 will replace this with GET /api/payment/history reading
// from the real Payment_Audit_Log table in the App database.

export const STATIC_BATCHES = [
  {
    batch_id: 'PAY-2026-03-A1B2C3D4',
    billing_month: '2026-03',
    executed_by: 'finance.test@chula.ac.th',
    executed_at: '2026-04-05T14:23:03+07:00',
    total_records: 8,
    total_amount: 5100,
    total_fee: 1020,
    status: 'SUCCESS',
    match_keys_snapshot: [
      '2026-03-15_DR001_HN001021_00210',
      '2026-03-15_DR002_HN001022_00270',
      '2026-03-16_DR003_HN001023_00220',
      '2026-03-17_DR001_HN001024_00341',
      '2026-03-18_DR002_HN001025_0220P',
      '2026-03-19_DR003_HN001026_00349',
      '2026-03-20_DR001_HN001027_00271',
      '2026-03-22_DR002_HN001028_00321',
    ],
  },
]
