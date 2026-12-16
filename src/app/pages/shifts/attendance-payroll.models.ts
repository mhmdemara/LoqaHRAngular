export type PayType = 'Deduction' | 'Earning';
export type AttendanceEventType = 'Late' | 'EarlyLeave' | 'Absence' | 'MissingPunch' | 'Overtime' | 'OnCall';
export type RuleAction = 'None' | 'DayPercent' | 'Days' | 'ActualMinutes';
export type RunStatus = 'Draft' | 'Approved' | 'Sent' | 'PartiallySent';
export type ErpStatus = 'NotSent' | 'Sent' | 'Failed' | 'Skipped';

export const EVENT_TYPES: AttendanceEventType[] = ['Late', 'EarlyLeave', 'Absence', 'MissingPunch', 'Overtime', 'OnCall'];
export const RULE_ACTIONS: RuleAction[] = ['None', 'DayPercent', 'Days', 'ActualMinutes'];

/** Absence and missing punch have no minute range. */
export const usesMinutes = (t: AttendanceEventType): boolean => t !== 'Absence' && t !== 'MissingPunch';

export interface PayCodeLine {
  salaryCodeId: number;
  salaryCode?: string;
  salaryCodeName?: string;
  percent: number;
}

export interface PayCode {
  id: number;
  code: string;
  name: string;
  type: PayType;
  rate: number;
  monthDays: number;
  maxDaysPerMonth?: number | null;
  isActive: boolean;
  lines: PayCodeLine[];
  usedInRules: number;
}

export interface RuleStep {
  occurrence: number;
  action: RuleAction;
  value: number;
}

export interface PayRule {
  id: number;
  name: string;
  eventType: AttendanceEventType;
  fromMinutes: number;
  toMinutes?: number | null;
  payCodeId: number;
  payCode?: string;
  payCodeName?: string;
  payType: PayType;
  isActive: boolean;
  steps: RuleStep[];
}

export interface PayrollRun {
  id: number;
  runNumber: string;
  year: number;
  month: number;
  status: RunStatus;
  notes?: string;
  generatedAt: string;
  generatedByName?: string;
  approvedAt?: string;
  approvedByName?: string;
  sentAt?: string;
  employees: number;
  linesCount: number;
  totalDeductions: number;
  totalEarnings: number;
  sentLines: number;
  failedLines: number;
}

export interface PayrollLine {
  id: number;
  userId: number;
  workerCode?: string;
  workerName?: string;
  departmentCode?: string;
  payCodeId: number;
  payCode?: string;
  payCodeName?: string;
  type: PayType;
  occurrences: number;
  days: number;
  minutes: number;
  dayValue: number;
  calculatedAmount: number;
  amount: number;
  isAdjusted: boolean;
  isExcluded: boolean;
  notes?: string;
  erpStatus: ErpStatus;
  erpTransactionCodeId?: string;
  erpMessage?: string;
}

export interface PayrollRunDetails extends PayrollRun {
  lines: PayrollLine[];
}

export interface PayrollEvent {
  date: string;
  eventType: AttendanceEventType;
  ruleName?: string;
  eventMinutes: number;
  scheduledMinutes: number;
  occurrence: number;
  action: RuleAction;
  value: number;
  days: number;
  minutes: number;
  amount: number;
}

export interface GenerateResult {
  runId: number;
  employees: number;
  lines: number;
  keptAdjustments: number;
  notApproved: string[];
  noSalary: string[];
  noCode: string[];
}

/** "15–30 min", "60+ min" */
export const rangeText = (from: number, to?: number | null): string => (to == null ? `${from}+` : `${from}–${to}`);
