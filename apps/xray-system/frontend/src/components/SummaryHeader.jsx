// Shared page header with title + optional subtitle. Used by all
// role-screen pages (DoctorPage, CoordinatorPage, FinancePage).
// Extracted from file-local copies in Task 7 per the three-strikes
// rule: Doctor + Coordinator + Finance = 3 consumers justify a
// shared component.

export default function SummaryHeader({ title, subtitle }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-2xl font-semibold text-foreground">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </header>
  )
}
