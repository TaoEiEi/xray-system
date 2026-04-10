// Role-to-landing-path mapping used by both the index route redirect
// and the LoginPage post-login navigation. Kept as a plain function
// export (no hooks, no components) so the file lives peacefully
// alongside other utility modules.

export function getRoleLanding(role) {
  switch (role) {
    case 'doctor':
      return '/doctor/todo'
    case 'coordinator':
      return '/coordinator/cases'
    case 'finance':
      return '/finance/payroll'
    default:
      return '/login'
  }
}
