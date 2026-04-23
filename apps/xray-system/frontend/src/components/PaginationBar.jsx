// Shared pagination bar. Hidden when there's nothing to paginate.

import { ChevronLeft, ChevronRight } from 'lucide-react'

const thaiNumber = new Intl.NumberFormat('th-TH')

export default function PaginationBar({
  page,
  totalPages,
  setPage,
  total,
  start,
  end,
}) {
  if (total === 0) return null
  if (totalPages <= 1) {
    return (
      <div className="mt-3 text-right text-xs text-muted-foreground">
        {thaiNumber.format(total)} รายการ
      </div>
    )
  }
  const canPrev = page > 1
  const canNext = page < totalPages
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">
        แสดง {thaiNumber.format(start + 1)}–{thaiNumber.format(end)} จาก{' '}
        {thaiNumber.format(total)} รายการ
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={!canPrev}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-3 py-1 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          ก่อนหน้า
        </button>
        <span className="text-xs text-muted-foreground">
          หน้า {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={!canNext}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-3 py-1 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          ถัดไป
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
