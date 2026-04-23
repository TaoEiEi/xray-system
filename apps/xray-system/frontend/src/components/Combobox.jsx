// Custom combobox — fully styled dropdown that matches the app theme.
// Replaces native <select> where visual consistency matters.
//
// Props:
//   options      { value, label }[]
//   value        selected value
//   onChange     (value) => void
//   disabled
//   placeholder  shown when no value / no options
//
// Not in scope: multi-select, async loading, tag input.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export default function Combobox({
  options = [],
  value,
  onChange,
  disabled = false,
  placeholder = 'เลือก...',
  id,
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open])

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  )

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-sm transition-colors duration-200 hover:border-primary/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span
          className={
            selected
              ? 'truncate text-foreground'
              : 'truncate text-muted-foreground'
          }
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 z-20 mt-1 overflow-hidden rounded-md border border-border bg-background shadow-lg">
          <ul
            role="listbox"
            className="max-h-64 overflow-y-auto py-1"
          >
            {options.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">
                ไม่มีตัวเลือก
              </li>
            ) : (
              options.map((o) => {
                const isSelected = o.value === value
                return (
                  <li
                    key={o.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(o.value)
                      setOpen(false)
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm transition-colors duration-150 hover:bg-muted ${
                      isSelected
                        ? 'bg-primary/10 font-medium text-primary'
                        : 'text-foreground'
                    }`}
                  >
                    <span className="truncate">{o.label}</span>
                    {isSelected && (
                      <Check className="h-4 w-4 flex-shrink-0 text-primary" />
                    )}
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
