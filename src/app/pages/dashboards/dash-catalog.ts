/**
 * Every dashboard / analytics page of the portal, in the order of the dashboards hub (/dashboard/all) and of
 * the switcher shown on top of each of them. Who can open each one comes from the menu (sidebar-data.ts,
 * filtered by NavCatalogService), so the hub never offers a page the user cannot open.
 *
 * Texts: dashHub.items.<key>.title / .desc (what it answers) / .source (where its numbers come from).
 */
export type DashGroup = 'me' | 'team' | 'company' | 'hrReports' | 'platform';

export interface DashEntry {
  key: string;
  route: string;
  icon: string;
  group: DashGroup;
}

export const DASH_GROUPS: DashGroup[] = ['me', 'team', 'company', 'hrReports', 'platform'];

export const DASHBOARDS: DashEntry[] = [
  { key: 'home', route: '/dashboard', icon: 'layout-dashboard', group: 'me' },

  { key: 'teamAttendance', route: '/team/team-attendance', icon: 'user-check', group: 'team' },
  { key: 'teamAttendanceReport', route: '/team/team-attendance-report', icon: 'report-analytics', group: 'team' },

  { key: 'company', route: '/dashboard/company', icon: 'chart-histogram', group: 'company' },
  { key: 'attendanceDaily', route: '/attendance/attendance-report', icon: 'calendar-stats', group: 'company' },
  { key: 'workflows', route: '/system/workflow-analytics', icon: 'git-branch', group: 'company' },
  { key: 'recruitment', route: '/recruitment/dashboard', icon: 'chart-pie', group: 'company' },

  { key: 'overview', route: '/reports/overview', icon: 'users', group: 'hrReports' },
  { key: 'turnover', route: '/reports/turnover', icon: 'arrows-exchange', group: 'hrReports' },
  { key: 'nitaqat', route: '/reports/nitaqat', icon: 'flag', group: 'hrReports' },
  { key: 'payroll', route: '/reports/payroll', icon: 'cash', group: 'hrReports' },
  { key: 'learning', route: '/reports/learning-talent', icon: 'school', group: 'hrReports' },
  { key: 'leaveBalance', route: '/reports/leave-balance', icon: 'scale', group: 'hrReports' },
  { key: 'builder', route: '/reports/builder', icon: 'adjustments', group: 'hrReports' },

  { key: 'platform', route: '/dashboard/platform', icon: 'building-skyscraper', group: 'platform' },
];

/** The hub itself. */
export const DASH_HUB_ROUTE = '/dashboard/all';

/** dashboard of the current url (exact route, query string ignored) */
export function dashOf(url: string): DashEntry | undefined {
  const path = url.split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
  return DASHBOARDS.find((d) => d.route === path);
}
