// Relative urgency ranks used by CasesTable's SLA sort.
// Overdue = most urgent; Completed = least urgent.

export const SLA_ORDER = {
  Overdue: 0,
  Warning: 1,
  'On Track': 2,
  Completed: 3,
}
