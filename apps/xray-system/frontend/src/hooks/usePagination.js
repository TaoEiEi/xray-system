// usePagination — client-side pagination helper shared across tables.
// Clamps the current page when the underlying item list shrinks (e.g.,
// after a search narrows results below the current offset).

import { useEffect, useState } from 'react'

export function usePagination(items, pageSize = 50) {
  const [page, setPage] = useState(1)

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
    if (page < 1) setPage(1)
  }, [page, totalPages])

  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  const end = Math.min(start + pageSize, total)
  const paginated = items.slice(start, end)

  return {
    paginated,
    page: safePage,
    setPage,
    totalPages,
    start,
    end,
    total,
  }
}
