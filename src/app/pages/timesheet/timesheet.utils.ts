export type DayStatus = 'Present' | 'Absent' | 'MissingPunch' | 'Leave' | 'Holiday' | 'OffDay' | 'Upcoming';

export interface TimesheetDay {
  date: string;
  status: DayStatus;
  scheduled?: string;
  scheduledMinutes: number;
  firstIn?: string;
  lastOut?: string;
  workedMinutes: number;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  overtimeMinutes: number;
  onCallMinutes: number;
  holiday?: string;
  hasPendingCorrection: boolean;
  hasPendingOvertime: boolean;
}

export interface TimesheetSummary {
  userId: number;
  workerCode?: string;
  workerName?: string;
  departmentCode?: string;
  year: number;
  month: number;
  scheduledDays: number;
  presentDays: number;
  absentDays: number;
  missingPunchDays: number;
  leaveDays: number;
  workedMinutes: number;
  scheduledMinutes: number;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  overtimeMinutes: number;
  onCallMinutes: number;
  pendingCorrections: number;
  pendingOvertime: number;
  periodStatus: 'Open' | 'Approved' | 'Rejected';
  approvedOn?: string;
  approvedByName?: string;
  comment?: string;
}

export interface TimesheetDetails extends TimesheetSummary {
  days: TimesheetDay[];
}

/** 135 -> "2:15" ; 0 -> "—" */
export const hm = (minutes: number | null | undefined): string => {
  if (!minutes) return '—';
  const m = Math.abs(minutes);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

/** "yyyy-MM" of a year / month */
export const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

/** month shown first: the current one */
export const currentMonth = () => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
};

export const shiftMonth = (year: number, month: number, by: number) => {
  const d = new Date(year, month - 1 + by, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
};

/** "2026-12-03T00:00:00" -> "2026-12-03" */
export const dayKey = (iso: string) => (iso || '').substring(0, 10);
