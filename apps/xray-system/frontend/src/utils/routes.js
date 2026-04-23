// Role-to-landing-path mapping used by both the index route redirect
// and the LoginPage post-login navigation. Kept as a plain function
// export (no hooks, no components) so the file lives peacefully
// alongside other utility modules.

export function getRoleLanding(role) {
  switch (role) {
    case 'doctor':
      return '/doctor/todo'
    // Task 16: manager lands on coordinator overview (clinical focus)
    case 'manager':
      return '/coordinator/cases'
    // Task 14: admin now has a proper landing — user management is the
    // primary admin action; overview + finance are navigated-to via the
    // sidebar.
    case 'admin':
      return '/admin/users'
    // Legacy Phase 1 roles — retained in case any path still maps them.
    case 'coordinator':
      return '/coordinator/cases'
    case 'finance':
      return '/finance/payroll'
    default:
      return '/login'
  }
}
