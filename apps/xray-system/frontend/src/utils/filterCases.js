// Pure filter logic for case lists. All filters AND together.
// slaStatus is OR within the group (e.g. Overdue OR Warning).

export const DEFAULT_FILTERS = {
  dateFrom: '',
  dateTo: '',
  period: 'all',        // 'all' | 'this_month' | 'last_month' | '3_months' | 'custom'
  slaStatus: [],        // [] = no filter; ['Overdue','Warning'] = either
  doctor: '',           // '' = all doctors
  paymentStatus: 'all', // 'all' | 'paid' | 'unpaid'
}

export function filterCases(cases, filters) {
  const { dateFrom, dateTo, slaStatus, doctor, paymentStatus } = filters
  return cases.filter((c) => {
    const rd = c.registed_date ? String(c.registed_date) : null
    if (dateFrom && rd && rd < dateFrom) return false
    if (dateTo && rd && rd > dateTo) return false
    if (slaStatus.length > 0 && !slaStatus.includes(c.sla_status)) return false
    if (doctor && c.doctor_xray_code !== doctor) return false
    if (paymentStatus === 'paid' && !c.is_paid) return false
    if (paymentStatus === 'unpaid' && c.is_paid) return false
    return true
  })
}

export function getDateRangeForPeriod(period) {
  const today = new Date()
  const y = today.getFullYear()
  const m = today.getMonth() // 0-based
  const iso = (d) => d.toISOString().slice(0, 10)
  if (period === 'this_month')
    return { dateFrom: iso(new Date(y, m, 1)), dateTo: iso(new Date(y, m + 1, 0)) }
  if (period === 'last_month')
    return { dateFrom: iso(new Date(y, m - 1, 1)), dateTo: iso(new Date(y, m, 0)) }
  if (period === '3_months')
    return { dateFrom: iso(new Date(y, m - 2, 1)), dateTo: iso(today) }
  return { dateFrom: '', dateTo: '' }
}
