// Visual SLA status badge used in cases tables across all three role
// screens. Maps the raw English sla_status strings (which match the
// spec's SQL-derived values) to Thai labels + semantic color tokens
// per Q3 of Task 5 shaping.
//
// Colors are audited in design-system/MASTER.md Phase 1 Deviations §2
// (green-600 / amber-500 / red-600 triad passes WCAG AA against sky-50).

const STATUS_CONFIG = {
  'On Track': {
    label: 'ตรงเวลา',
    className: 'bg-success text-white',
  },
  Warning: {
    label: 'เตือน',
    className: 'bg-warning text-white',
  },
  Overdue: {
    label: 'เกินกำหนด',
    className: 'bg-destructive text-white',
  },
  Completed: {
    label: 'เสร็จสิ้น',
    className: 'bg-primary text-primary-foreground',
  },
}

export default function SLABadge({ sla_status }) {
  const config = STATUS_CONFIG[sla_status]
  const label = config?.label ?? sla_status
  const className = config?.className ?? 'bg-muted text-muted-foreground'
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  )
}
