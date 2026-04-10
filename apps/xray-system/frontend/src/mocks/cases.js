// Mock case fixture for the CUSDC X-Ray System Phase 1 demo.
//
// Anchored to TODAY = '2026-04-10' so SLA buckets are deterministic and
// don't drift with the real clock. 40 cases distributed:
//   - 10 On Track (aging 0–4, not yet verified)
//   -  6 Warning  (aging 5–7, not yet verified)
//   -  4 Overdue  (aging >7, not yet verified)
//   - 16 Completed (verify_date set):
//       *  8 paid in last payroll (billing_month 2026-03)
//       *  5 unpaid verified in April (current month's payroll preview)
//       *  3 carry-forward unpaid verified in March
//   -  4 Unmatched (3 MOR-only + 1 PCC-only)
//
// Categories: 20 intra_oral / 10 extra_oral / 6 ct_scan / 4 other.
// Doctors:    DR001 (13) / DR002 (14) / DR003 (13).
// Names:      ~70% Thai / ~30% Latin (proves IBM Plex Sans Thai handles
//             both scripts side by side in tables).
//
// Each case object intentionally mirrors the merged shape of MOR_QUERY +
// PCC_QUERY in cusdc-xray-spec-v1.md so screens written against this
// fixture will continue to work when Phase 2 swaps in real API responses.
//
// Status semantics (A/S/R/V from spec components/StatusBadge.jsx) are
// deferred per Q3 of Task 4 shaping — verify_date alone is the
// authoritative "is verified" signal for Phase 1.

export const TODAY = '2026-04-10'

const DR_NAMES = {
  DR001: 'ทพ. สมชาย วงศ์วัฒนา',
  DR002: 'ทพญ. นภาพร อินทร์สุข',
  DR003: 'Dr. James Anderson',
}

function daysBetween(later, earlier) {
  const ms = new Date(later).getTime() - new Date(earlier).getTime()
  return Math.floor(ms / 86_400_000)
}

function deriveSla(registedDate, verifyDate) {
  const aging_days = daysBetween(TODAY, registedDate)
  let sla_status
  if (verifyDate) sla_status = 'Completed'
  else if (aging_days > 7) sla_status = 'Overdue'
  else if (aging_days >= 5) sla_status = 'Warning'
  else sla_status = 'On Track'
  return { aging_days, sla_status }
}

const RAW = [
  // ── On Track (10 cases, aging 0–4, verify_date null) ──────────────────────
  { hn:'HN001001', patient_name:'นาย สมพงษ์ ใจดี',          doctor_xray_code:'DR001', registed_date:'2026-04-10', registed_time:'09:30:00', pricing_code:'00210', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001002', patient_name:'Mrs. Sarah Johnson',         doctor_xray_code:'DR001', registed_date:'2026-04-10', registed_time:'10:15:00', pricing_code:'00270', pricing_name:'X-Ray Bitewing',          xray_category:'intra_oral', xray_sub_type:'BW',    price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001003', patient_name:'นางสาว มาลี รักดี',           doctor_xray_code:'DR002', registed_date:'2026-04-09', registed_time:'14:00:00', pricing_code:'00340', pricing_name:'X-Ray Lateral Ceph 8x10', xray_category:'extra_oral', xray_sub_type:'8x10',  price:800,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001004', patient_name:'นาย วิชัย ศรีสุข',            doctor_xray_code:'DR003', registed_date:'2026-04-09', registed_time:'15:30:00', pricing_code:'00220', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001005', patient_name:'Mr. David Lee',              doctor_xray_code:'DR001', registed_date:'2026-04-08', registed_time:'11:20:00', pricing_code:'00349', pricing_name:'CT Scan Maxillofacial',   xray_category:'ct_scan',    xray_sub_type:'CT',    price:2500, verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001006', patient_name:'นางสาว ปนัดดา จันทร์เพ็ญ',     doctor_xray_code:'DR002', registed_date:'2026-04-08', registed_time:'13:45:00', pricing_code:'0220P', pricing_name:'X-Ray Periapical No.1',  xray_category:'intra_oral', xray_sub_type:'No.1',  price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001007', patient_name:'นาย อนุชา พรหมมา',            doctor_xray_code:'DR003', registed_date:'2026-04-07', registed_time:'09:00:00', pricing_code:'00321', pricing_name:'X-Ray Panoramic 10x12',   xray_category:'extra_oral', xray_sub_type:'10x12', price:800,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001008', patient_name:'Ms. Emma Wilson',            doctor_xray_code:'DR001', registed_date:'2026-04-07', registed_time:'10:30:00', pricing_code:'00500', pricing_name:'X-Ray Other - Specialty',xray_category:'other',      xray_sub_type:'Other', price:500,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001009', patient_name:'นางสาว สุดา ทองคำ',           doctor_xray_code:'DR002', registed_date:'2026-04-06', registed_time:'14:15:00', pricing_code:'00270', pricing_name:'X-Ray Bitewing',          xray_category:'intra_oral', xray_sub_type:'BW',    price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001010', patient_name:'นาย ธนา รักไทย',              doctor_xray_code:'DR003', registed_date:'2026-04-06', registed_time:'16:00:00', pricing_code:'00342', pricing_name:'X-Ray Cone Beam 8x10',    xray_category:'extra_oral', xray_sub_type:'8x10',  price:800,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },

  // ── Warning (6 cases, aging 5–7, verify_date null) ────────────────────────
  { hn:'HN001011', patient_name:'นาง สมจิต ดำรงค์',            doctor_xray_code:'DR003', registed_date:'2026-04-05', registed_time:'09:00:00', pricing_code:'00210', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001012', patient_name:'นาย ประเสริฐ บุญมา',          doctor_xray_code:'DR002', registed_date:'2026-04-05', registed_time:'11:30:00', pricing_code:'00271', pricing_name:'X-Ray Bitewing ext',      xray_category:'intra_oral', xray_sub_type:'BW',    price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001013', patient_name:'Mr. Michael Brown',          doctor_xray_code:'DR003', registed_date:'2026-04-04', registed_time:'13:00:00', pricing_code:'00340', pricing_name:'X-Ray Lateral Ceph 8x10', xray_category:'extra_oral', xray_sub_type:'8x10',  price:800,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001014', patient_name:'นางสาว ณัฐพร แสงทอง',         doctor_xray_code:'DR001', registed_date:'2026-04-04', registed_time:'15:15:00', pricing_code:'347.3', pricing_name:'CT Scan Sinus',           xray_category:'ct_scan',    xray_sub_type:'CT',    price:2500, verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001015', patient_name:'เด็กชาย กิตติ มะลิวัลย์',         doctor_xray_code:'DR002', registed_date:'2026-04-03', registed_time:'10:00:00', pricing_code:'0270P', pricing_name:'X-Ray Bitewing No.1',     xray_category:'intra_oral', xray_sub_type:'No.1',  price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001016', patient_name:'นาย วิรัช สุขใจ',              doctor_xray_code:'DR003', registed_date:'2026-04-03', registed_time:'14:30:00', pricing_code:'00330', pricing_name:'X-Ray Panoramic Standard',xray_category:'extra_oral', xray_sub_type:'10x12', price:800,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },

  // ── Overdue (4 cases, aging >7, verify_date null) ─────────────────────────
  { hn:'HN001017', patient_name:'Ms. Olivia Davis',           doctor_xray_code:'DR001', registed_date:'2026-04-02', registed_time:'09:30:00', pricing_code:'00220', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001018', patient_name:'นางสาว ปิยะดา รุ่งเรือง',        doctor_xray_code:'DR002', registed_date:'2026-04-01', registed_time:'11:00:00', pricing_code:'00240', pricing_name:'X-Ray Periapical No.4',  xray_category:'intra_oral', xray_sub_type:'No.4',  price:200,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001019', patient_name:'นาย ภูวดล จันทร์ส่อง',          doctor_xray_code:'DR003', registed_date:'2026-03-30', registed_time:'14:00:00', pricing_code:'00343', pricing_name:'X-Ray Skull 14x17',       xray_category:'extra_oral', xray_sub_type:'14x17', price:800,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001020', patient_name:'นางสาว อัจฉรา เพชรงาม',        doctor_xray_code:'DR003', registed_date:'2026-03-25', registed_time:'15:30:00', pricing_code:'00600', pricing_name:'X-Ray Other - Wrist',     xray_category:'other',      xray_sub_type:'Other', price:500,  verify_date:null,         unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },

  // ── Completed: paid in last payroll (8 cases, billing_month 2026-03) ──────
  { hn:'HN001021', patient_name:'นาย สุรชัย พิทักษ์',            doctor_xray_code:'DR001', registed_date:'2026-03-15', registed_time:'09:00:00', pricing_code:'00210', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:'2026-03-16', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },
  { hn:'HN001022', patient_name:'นาง รัตนา ใจงาม',              doctor_xray_code:'DR002', registed_date:'2026-03-15', registed_time:'10:30:00', pricing_code:'00270', pricing_name:'X-Ray Bitewing',          xray_category:'intra_oral', xray_sub_type:'BW',    price:200,  verify_date:'2026-03-16', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },
  { hn:'HN001023', patient_name:'Mr. William Taylor',         doctor_xray_code:'DR003', registed_date:'2026-03-16', registed_time:'11:00:00', pricing_code:'00220', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:'2026-03-17', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },
  { hn:'HN001024', patient_name:'นาย อภิชาติ คงดี',             doctor_xray_code:'DR001', registed_date:'2026-03-17', registed_time:'13:00:00', pricing_code:'00341', pricing_name:'X-Ray Lateral Ceph 8x10 ext',xray_category:'extra_oral',xray_sub_type:'8x10',  price:800,  verify_date:'2026-03-18', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },
  { hn:'HN001025', patient_name:'นางสาว วรรณิดา รัตนพร',        doctor_xray_code:'DR002', registed_date:'2026-03-18', registed_time:'14:30:00', pricing_code:'0220P', pricing_name:'X-Ray Periapical No.1',  xray_category:'intra_oral', xray_sub_type:'No.1',  price:200,  verify_date:'2026-03-19', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },
  { hn:'HN001026', patient_name:'Ms. Sophie Anderson',        doctor_xray_code:'DR003', registed_date:'2026-03-19', registed_time:'09:30:00', pricing_code:'00349', pricing_name:'CT Scan Maxillofacial',   xray_category:'ct_scan',    xray_sub_type:'CT',    price:2500, verify_date:'2026-03-20', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },
  { hn:'HN001027', patient_name:'นาย เฉลิม พรรุ่งโรจน์',          doctor_xray_code:'DR001', registed_date:'2026-03-20', registed_time:'11:15:00', pricing_code:'00271', pricing_name:'X-Ray Bitewing ext',      xray_category:'intra_oral', xray_sub_type:'BW',    price:200,  verify_date:'2026-03-21', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },
  { hn:'HN001028', patient_name:'นางสาว วาสนา จันทร์อินทร์',       doctor_xray_code:'DR002', registed_date:'2026-03-22', registed_time:'14:00:00', pricing_code:'00321', pricing_name:'X-Ray Panoramic 10x12',   xray_category:'extra_oral', xray_sub_type:'10x12', price:800,  verify_date:'2026-03-23', unmatched_source:null, is_paid:true,  paid_date:'2026-04-05', billing_month:'2026-03' },

  // ── Completed: unpaid, verified in April (5 — current payroll preview) ────
  { hn:'HN001029', patient_name:'นาย ธีรพงศ์ บุญมี',             doctor_xray_code:'DR001', registed_date:'2026-03-28', registed_time:'10:00:00', pricing_code:'00270', pricing_name:'X-Ray Bitewing',          xray_category:'intra_oral', xray_sub_type:'BW',    price:200,  verify_date:'2026-04-01', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001030', patient_name:'Mr. Thomas Martin',          doctor_xray_code:'DR002', registed_date:'2026-03-30', registed_time:'13:00:00', pricing_code:'00210', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:'2026-04-02', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001031', patient_name:'เด็กหญิง ปริณดา สุขสม',          doctor_xray_code:'DR003', registed_date:'2026-04-01', registed_time:'09:30:00', pricing_code:'00342', pricing_name:'X-Ray Cone Beam 8x10',    xray_category:'extra_oral', xray_sub_type:'8x10',  price:800,  verify_date:'2026-04-03', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001032', patient_name:'นาย ชัยวัฒน์ พิมพ์ทอง',          doctor_xray_code:'DR001', registed_date:'2026-04-03', registed_time:'14:00:00', pricing_code:'347.4', pricing_name:'CT Scan Mandible',        xray_category:'ct_scan',    xray_sub_type:'CT',    price:2500, verify_date:'2026-04-05', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001033', patient_name:'นางสาว ยุพา รักดี',             doctor_xray_code:'DR002', registed_date:'2026-04-05', registed_time:'11:00:00', pricing_code:'00344', pricing_name:'X-Ray Skull AP 14x17',    xray_category:'extra_oral', xray_sub_type:'14x17', price:800,  verify_date:'2026-04-07', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },

  // ── Completed: carry-forward unpaid (3 — verified in March, missed last) ──
  { hn:'HN001034', patient_name:'นาย ทศพล จิตเจริญ',             doctor_xray_code:'DR001', registed_date:'2026-03-12', registed_time:'09:00:00', pricing_code:'00220', pricing_name:'X-Ray Periapical No.2',  xray_category:'intra_oral', xray_sub_type:'No.2',  price:200,  verify_date:'2026-03-13', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001035', patient_name:'นางสาว สุภาพร แก้วใส',           doctor_xray_code:'DR002', registed_date:'2026-03-25', registed_time:'10:30:00', pricing_code:'0270P', pricing_name:'X-Ray Bitewing No.1',     xray_category:'intra_oral', xray_sub_type:'No.1',  price:200,  verify_date:'2026-03-26', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001036', patient_name:'Ms. Charlotte Garcia',       doctor_xray_code:'DR003', registed_date:'2026-03-28', registed_time:'14:00:00', pricing_code:'00348', pricing_name:'CT Scan Full Skull',      xray_category:'ct_scan',    xray_sub_type:'CT',    price:2500, verify_date:'2026-03-29', unmatched_source:null, is_paid:false, paid_date:null,         billing_month:null },

  // ── Unmatched (4 cases — 3 MOR-only + 1 PCC-only) ─────────────────────────
  { hn:'HN001037', patient_name:'Mr. Daniel Kim',             doctor_xray_code:'DR001', registed_date:'2026-04-08', registed_time:'13:00:00', pricing_code:'00240', pricing_name:'X-Ray Periapical No.4',  xray_category:'intra_oral', xray_sub_type:'No.4',  price:200,  verify_date:null,         unmatched_source:'MOR only', is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001038', patient_name:'นาย วันชัย พงษ์ศิริ',           doctor_xray_code:'DR002', registed_date:'2026-04-09', registed_time:'09:15:00', pricing_code:'00800', pricing_name:'X-Ray Other - Misc',      xray_category:'other',      xray_sub_type:'Other', price:500,  verify_date:null,         unmatched_source:'MOR only', is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001039', patient_name:'Ms. Isabella Rossi',         doctor_xray_code:'DR003', registed_date:'2026-04-07', registed_time:'11:30:00', pricing_code:'00349', pricing_name:'CT Scan Maxillofacial',   xray_category:'ct_scan',    xray_sub_type:'CT',    price:2500, verify_date:null,         unmatched_source:'MOR only', is_paid:false, paid_date:null,         billing_month:null },
  { hn:'HN001040', patient_name:'Mr. John Smith',             doctor_xray_code:'DR002', registed_date:'2026-04-09', registed_time:'16:00:00', pricing_code:'00700', pricing_name:'X-Ray Other - Chest',     xray_category:'other',      xray_sub_type:'Other', price:500,  verify_date:null,         unmatched_source:'PCC only', is_paid:false, paid_date:null,         billing_month:null },
]

export const CASES = RAW.map((c) => ({
  ...c,
  doctor_name: DR_NAMES[c.doctor_xray_code],
  doctor_fee_20: Math.round(c.price * 0.2 * 100) / 100,
  match_key: `${c.registed_date}_${c.doctor_xray_code}_${c.hn}_${c.pricing_code}`,
  ...deriveSla(c.registed_date, c.verify_date),
}))
