/** mirrors backend/dashboard/DashboardDtos.cs (camelCase JSON) */

export interface NamedValue { key: string; label: string | null; value: number; }
export interface SeriesPoint { period: string; values: Record<string, number>; }
export interface PeriodDto { from: string; to: string; }

export interface RequestTypeStats {
  type: string; total: number; pending: number; approved: number; rejected: number; cancelled: number; hasStatus: boolean;
}
export interface UpcomingLeave { userId: number; employeeName: string; leaveType: string; from: string; to: string; days: number; }

export interface CompanyDashboard {
  period: PeriodDto;
  generatedAt: string;
  workforce: { activeEmployees: number; joiners: number; leavers: number; turnoverRate: number; activeEmployeesPrevious: number };
  today: { date: string; isHoliday: boolean; present: number; checkedOut: number; onLeave: number; notCheckedIn: number; onPermission: number };
  approvals: { pending: number; pendingOverThreeDays: number; oldestPendingDays: number; pendingByType: NamedValue[]; approvalRate: number };
  requests: RequestTypeStats[];
  requestsTrend: SeriesPoint[];
  attendanceTrend: SeriesPoint[];
  leaveDaysByType: NamedValue[];
  upcomingLeaves: UpcomingLeave[];
  headcountByTeam: NamedValue[];
  headcountByGender: NamedValue[];
  recruitment: { openJobs: number; openVacancies: number; applications: number; hires: number; byStage: NamedValue[]; bySource: NamedValue[] };
  evaluation: {
    cycleId: number | null; cycleName: string | null; cycleStatus: string | null; endDate: string | null;
    participants: number; assignmentsTotal: number; assignmentsSubmitted: number; completionRate: number;
  };
  money: { loansApproved: number; expensesApproved: number; expensesPending: number };
}

export interface CompanyRow {
  tenantId: number; name: string; code: string; plan: string | null; status: string;
  employees: number; createdAt: string; subscriptionEnds: string | null;
}

export interface PlatformDashboard {
  period: PeriodDto;
  generatedAt: string;
  companies: number; activeCompanies: number; trialCompanies: number; expiredCompanies: number;
  newCompanies: number; newCompaniesPrevious: number;
  mrr: number; revenue: number; revenuePrevious: number; trialConversionRate: number;
  totalEmployees: number; activeUsersToday: number;
  monthly: SeriesPoint[];
  byStatus: NamedValue[];
  byPlan: NamedValue[];
  trialsEndingSoon: CompanyRow[];
  recentSignups: CompanyRow[];
  topCompanies: CompanyRow[];
}

/** period presets of the filter row */
export type PeriodPreset = 'month' | 'lastMonth' | 'quarter' | 'year' | 'last30';

export function presetRange(p: PeriodPreset, now = new Date()): { from: Date; to: Date } {
  const y = now.getFullYear(), m = now.getMonth();
  switch (p) {
    case 'lastMonth': return { from: new Date(y, m - 1, 1), to: new Date(y, m, 0) };
    case 'quarter': { const q = Math.floor(m / 3) * 3; return { from: new Date(y, q, 1), to: new Date(y, q + 3, 0) }; }
    case 'year': return { from: new Date(y, 0, 1), to: new Date(y, 11, 31) };
    case 'last30': { const f = new Date(now); f.setDate(f.getDate() - 29); return { from: f, to: now }; }
    default: return { from: new Date(y, m, 1), to: new Date(y, m + 1, 0) };
  }
}

export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** change vs previous value, in %; null when there is no base */
export function delta(current: number, previous: number): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** API returns { isSuccess, data } */
export function unwrapData<T>(res: any): T | null {
  if (!res || res.isSuccess === false) return null;
  return (res.data ?? null) as T | null;
}
