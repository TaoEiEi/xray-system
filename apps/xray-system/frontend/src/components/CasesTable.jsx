import { useMemo, useState } from 'react'
import { Search, ChevronsUpDown, ChevronUp, ChevronDown, Copy, Check } from 'lucide-react'
import SLABadge from './SLABadge'
import PaginationBar from './PaginationBar'
import { usePagination } from '../hooks/usePagination'
import { SLA_ORDER } from '../utils/sortCases'

// Reusable data table for case lists. Configurable via two boolean
// props so the same component serves both the "cases" and "unmatched"
// views across all three role screens.
//
// Deviation from cusdc-xray-spec-v1.md: the spec lists CasesTable and
// UnmatchedTable as separate components, but the difference was small
// enough (one extra column + different empty message) to justify a
// single configurable component instead. Approved as Q4 (a) of Task 5
// shaping — documented here and in the commit message for auditability.
//
// Phase 2 addition (Task 11): loading/error/retry props so the same
// component renders the three async states. `xray_category` and
// `xray_sub_type` are optional — real API data doesn't classify yet;
// pricing_code is shown as a fallback so the X-Ray column is never
// blank.
//
// Task 15 addition: client-side pagination (default 50/page) + optional
// search filter (case-insensitive substring against patient_name, hn,
// doctor_name, pricing_name, pricing_code, match_key). Filter applies
// before pagination so search results are paginated naturally.

const thaiNumber = new Intl.NumberFormat('th-TH')

function RequestIdCell({ id }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard unavailable — value is still visible for manual copy
    }
  }
  return (
    <div className="flex items-center gap-1.5">
      <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">{id}</code>
      <button
        type="button"
        onClick={copy}
        title="คัดลอก Request ID"
        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
      >
        {copied
          ? <Check className="h-3 w-3 text-success" />
          : <Copy className="h-3 w-3" />}
      </button>
    </div>
  )
}

function matchesSearch(c, q) {
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  const haystack = [
    c.patient_name,
    c.hn,
    c.doctor_name,
    c.doctor_xray_code,
    c.pricing_name,
    c.pricing_code,
    c.request_id,
    c.match_key,
  ]
    .filter((v) => v != null)
    .join(' | ')
    .toLowerCase()
  return haystack.includes(needle)
}

export default function CasesTable({
  cases = [],
  showDoctorColumn = true,
  showUnmatchedSourceColumn = false,
  showPaidColumn = false,
  emptyMessage = 'ไม่มีข้อมูล',
  loading = false,
  error = null,
  onRetry = null,
  searchable = false,
  pageSize = 50,
  defaultSort = null,
  // Optional per-row action renderer. When provided, an extra right-most
  // column is added. Function receives the case object and returns ReactNode.
  // Return null to render an empty cell for that row.
  rowActions = null,
  // Task 17: optional selection mode. When provided, render a checkbox
  // column + select-all toggle in the header. `selection` shape:
  //   { selected: Set<match_key>, onToggle: (match_key)=>void,
  //     onToggleAll: (visibleMatchKeys: string[])=>void }
  // The onToggleAll receives the CURRENT visible (filtered) match_keys
  // so select-all scopes to the search-narrowed view.
  selection = null,
}) {
  const [query, setQuery] = useState('')
  const [sortCol, setSortCol] = useState(defaultSort?.col ?? null)
  const [sortDir, setSortDir] = useState(defaultSort?.dir ?? 'asc')

  const handleSortClick = (col) => {
    if (sortCol !== col) {
      setSortCol(col)
      setSortDir('asc')
    } else {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    }
    setPage(1)
  }

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return cases
    return cases.filter((c) => matchesSearch(c, query))
  }, [cases, query, searchable])

  const sorted = useMemo(() => {
    if (!sortCol) return filtered
    const dir = sortDir === 'asc' ? 1 : -1
    const copy = [...filtered]
    if (sortCol === 'registered') {
      copy.sort(
        (a, b) => dir * (a.registed_date ?? '').localeCompare(b.registed_date ?? ''),
      )
    } else if (sortCol === 'fee') {
      copy.sort(
        (a, b) => dir * ((a.doctor_fee_20 ?? 0) - (b.doctor_fee_20 ?? 0)),
      )
    } else if (sortCol === 'sla') {
      copy.sort((a, b) => {
        const aRank = SLA_ORDER[a.sla_status] ?? 99
        const bRank = SLA_ORDER[b.sla_status] ?? 99
        if (aRank !== bRank) return dir * (aRank - bRank)
        // Same bucket → secondary sort by aging_days.
        // Active buckets (Overdue/Warning/On Track): oldest first on ASC
        //   (most urgent at top).
        // Completed bucket: newest first on ASC (old completions are
        //   stale history, recent ones are more relevant).
        const aAge = a.aging_days ?? 0
        const bAge = b.aging_days ?? 0
        const isCompleted = a.sla_status === 'Completed'
        return dir * (isCompleted ? aAge - bAge : bAge - aAge)
      })
    }
    return copy
  }, [filtered, sortCol, sortDir])

  const { paginated, page, setPage, totalPages, start, end, total } =
    usePagination(sorted, pageSize)

  if (loading) {
    return (
      <div className="rounded-md border border-border bg-background p-12 text-center text-sm text-muted-foreground shadow-sm">
        กำลังโหลด...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/50 bg-background p-6 shadow-sm">
        <p className="font-semibold text-destructive">เกิดข้อผิดพลาด</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error.message || String(error)}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            ลองใหม่
          </button>
        )}
      </div>
    )
  }

  const hasCases = paginated.length > 0
  const columnCount =
    8 +
    (showDoctorColumn ? 1 : 0) +
    (showUnmatchedSourceColumn ? 1 : 0) +
    (showPaidColumn ? 1 : 0) +
    (selection ? 1 : 0) +
    (rowActions ? 1 : 0)

  // rowActions column adds 1 to span
  const allVisibleKeys = sorted.map((c) => c.match_key).filter(Boolean)
  const visibleSelectedCount = selection
    ? allVisibleKeys.filter((k) => selection.selected.has(k)).length
    : 0
  const headerState = selection
    ? visibleSelectedCount === 0
      ? 'none'
      : visibleSelectedCount === allVisibleKeys.length
        ? 'all'
        : 'some'
    : null

  const sortIcon = (col) => {
    if (sortCol !== col)
      return <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
    return sortDir === 'asc' ? (
      <ChevronUp className="h-3.5 w-3.5" />
    ) : (
      <ChevronDown className="h-3.5 w-3.5" />
    )
  }

  const sortableHeaderClasses =
    'inline-flex cursor-pointer items-center gap-1 rounded px-1 -mx-1 transition-colors duration-200 hover:bg-background/50'

  return (
    <div>
      {searchable && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหา: ชื่อคนไข้ / HN / แพทย์ / บริการ"
              className="block w-full rounded-md border border-border bg-background py-1.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="cursor-pointer text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              ล้าง
            </button>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-md border border-border bg-background shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {selection && (
                <th className="w-10 px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    aria-label="เลือก / ยกเลิกทั้งหมด"
                    checked={headerState === 'all'}
                    ref={(el) => {
                      if (el) el.indeterminate = headerState === 'some'
                    }}
                    onChange={() => selection.onToggleAll(allVisibleKeys)}
                    className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
                  />
                </th>
              )}
              <th className="px-4 py-3 text-left">Request ID</th>
              <th className="px-4 py-3 text-left">ผู้ป่วย</th>
              <th className="px-4 py-3 text-left">X-Ray</th>
              <th className="px-4 py-3 text-left">บริการ</th>
              <th className="px-4 py-3 text-right">ราคาเต็ม</th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => handleSortClick('fee')}
                  className={sortableHeaderClasses}
                  title="คลิกเพื่อเรียงตามค่าตอบแทน"
                >
                  ค่าตอบแทน (20%)
                  {sortIcon('fee')}
                </button>
              </th>
              <th className="px-4 py-3 text-left">
                <button
                  type="button"
                  onClick={() => handleSortClick('registered')}
                  className={sortableHeaderClasses}
                  title="คลิกเพื่อเรียงตามวันที่ลงทะเบียน"
                >
                  วันที่ลงทะเบียน
                  {sortIcon('registered')}
                </button>
              </th>
              {showDoctorColumn && <th className="px-4 py-3 text-left">แพทย์</th>}
              {showUnmatchedSourceColumn && <th className="px-4 py-3 text-left">แหล่งข้อมูล</th>}
              <th className="px-4 py-3 text-left">
                <button
                  type="button"
                  onClick={() => handleSortClick('sla')}
                  className={sortableHeaderClasses}
                  title="คลิกเพื่อเรียงตาม SLA"
                >
                  SLA
                  {sortIcon('sla')}
                </button>
              </th>
              {showPaidColumn && <th className="px-4 py-3 text-left">สถานะจ่าย</th>}
              {rowActions && <th className="px-4 py-3 text-right">จัดการ</th>}
            </tr>
          </thead>
          <tbody>
            {hasCases ? (
              paginated.map((c) => (
                <tr
                  key={c.match_key}
                  className="border-t border-border transition-colors duration-200 hover:bg-muted/50"
                >
                  {selection && (
                    <td className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="เลือกรายการนี้"
                        checked={selection.selected.has(c.match_key)}
                        onChange={() => selection.onToggle(c.match_key)}
                        className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
                      />
                    </td>
                  )}
                  <td className="px-4 py-3">
                    {c.request_id
                      ? <RequestIdCell id={c.request_id} />
                      : <span className="text-xs text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-foreground">{c.patient_name || '—'}</div>
                    <div className="text-xs text-muted-foreground">{c.hn || ''}</div>
                  </td>
                  <td className="px-4 py-3">
                    {c.xray_category ? (
                      <>
                        <div className="font-medium capitalize text-foreground">
                          {c.xray_category.replace('_', ' ')}
                        </div>
                        <div className="text-xs text-muted-foreground">{c.xray_sub_type}</div>
                      </>
                    ) : (
                      <div className="font-medium text-foreground">{c.pricing_code || '—'}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.pricing_name || ''}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {c.price != null ? `฿${thaiNumber.format(c.price)}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-primary">
                    {c.doctor_fee_20 != null
                      ? `฿${thaiNumber.format(c.doctor_fee_20)}`
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.registed_date || ''}</td>
                  {showDoctorColumn && (
                    <td className="px-4 py-3 text-muted-foreground">{c.doctor_name || ''}</td>
                  )}
                  {showUnmatchedSourceColumn && (
                    <td className="px-4 py-3 text-xs font-medium text-muted-foreground">
                      {c.unmatched_source || ''}
                    </td>
                  )}
                  <td className="px-4 py-3">
                    {c.sla_status && <SLABadge sla_status={c.sla_status} />}
                    {c.aging_days != null && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        {c.aging_days} วัน
                      </div>
                    )}
                    {c.is_manual_resolve && (
                      <div className="mt-1">
                        <span
                          title={`ยืนยันโดย: ${c.manual_resolved_by}${c.manual_resolve_note ? ` · ${c.manual_resolve_note}` : ''}`}
                          className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                        >
                          ยืนยันด้วยตนเอง
                        </span>
                      </div>
                    )}
                  </td>
                  {showPaidColumn && (
                    <td className="px-4 py-3">
                      {c.sla_status === 'Completed' ? (
                        c.is_paid ? (
                          <span className="inline-flex items-center rounded-full bg-success px-2.5 py-0.5 text-xs font-semibold text-white">
                            จ่ายแล้ว
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-warning/20 px-2.5 py-0.5 text-xs font-semibold text-warning">
                            รอจ่าย
                          </span>
                        )
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  )}
                  {rowActions && (
                    <td className="px-4 py-3 text-right">
                      {rowActions(c)}
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columnCount}
                  className="px-4 py-12 text-center text-muted-foreground"
                >
                  {searchable && query.trim()
                    ? 'ไม่พบรายการที่ตรงกับคำค้นหา'
                    : emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        totalPages={totalPages}
        setPage={setPage}
        total={total}
        start={start}
        end={end}
      />
    </div>
  )
}
