// Thai labels shared across components for values coming back from the
// API (roles, date formatting, etc.). Keeping them in one place means
// wording is consistent and future-proof.

export const ROLE_LABELS = {
  doctor: 'แพทย์',
  manager: 'ผู้จัดการ',
  admin: 'ผู้ดูแลระบบ',
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || role
}

// Thai month names used by billing-month formatting.
const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
]

// CE → BE (พ.ศ.) — Thai convention uses Buddhist Era in civilian dates.
// Internal storage (APIs, filenames, DB) stays in CE.
export function toBuddhistYear(ceYear) {
  return ceYear + 543
}

// "2026-04" → "เมษายน 2569". Returns the original string on parse fail.
export function formatBillingMonth(ym) {
  if (!ym) return ''
  const [y, m] = String(ym).split('-').map(Number)
  if (!y || !m || m < 1 || m > 12) return String(ym)
  return `${THAI_MONTHS_FULL[m - 1]} ${toBuddhistYear(y)}`
}
