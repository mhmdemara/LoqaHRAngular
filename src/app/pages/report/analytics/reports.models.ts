/** Phase 3 reports models (LoqaHRAPI LoqaHR.Dtos.Reports). */

export interface CountRow { key: string; count: number; percent: number; }
export interface MonthPoint { month: string; value: number; }

export interface Headcount {
  date: string; total: number; saudi: number; nonSaudi: number; male: number; female: number; averageAge: number; averageService: number;
  hiresLast12: number; exitsLast12: number; byDepartment: CountRow[]; byNationality: CountRow[]; byAge: CountRow[]; byService: CountRow[];
  byContract: CountRow[]; trend: MonthPoint[]; missingNationality: number; missingBirthDate: number; inactiveWithoutExitDate: number;
}

export interface TurnoverMonth {
  month: string; opening: number; closing: number; average: number; hires: number; exits: number; voluntary: number; involuntary: number; rate: number;
}
export interface TurnoverDept { department: string; averageHeadcount: number; hires: number; exits: number; voluntary: number; rate: number; }
export interface Turnover {
  from: string; to: string; averageHeadcount: number; hires: number; exits: number; voluntary: number; involuntary: number; other: number;
  rate: number; voluntaryRate: number; annualizedRate: number; earlyExits: number; averageServiceOfLeavers: number; saudiRate: number;
  nonSaudiRate: number; months: TurnoverMonth[]; departments: TurnoverDept[]; reasons: CountRow[];
}

export type NitaqatBand = 'NotSet' | 'Red' | 'LowGreen' | 'MidGreen' | 'HighGreen' | 'Platinum';
export const BANDS: NitaqatBand[] = ['Red', 'LowGreen', 'MidGreen', 'HighGreen', 'Platinum'];
export interface NitaqatEmployee {
  userId: number; code?: string; name: string; department?: string; nationality?: string; isDisabled: boolean; totalSalary: number;
  weight: number; rule: 'Full' | 'Disabled' | 'LowSalaryHalf' | 'LowSalaryNone' | 'NonSaudi';
}
export interface Nitaqat {
  date: string; employees: number; saudiHeads: number; saudiWeighted: number; nonSaudi: number; ratio: number; band: NitaqatBand;
  nextBand?: NitaqatBand; nextBandRatio?: number; saudisToNextBand?: number; marginSaudis?: number; lowSalarySaudis: number;
  disabledSaudis: number; missingNationality: number; thresholds: Record<string, number>; trend: MonthPoint[]; byDepartment: CountRow[];
  saudis: NitaqatEmployee[];
}

export interface PayrollDept { department: string; employees: number; basic: number; total: number; average: number; lines: Record<string, number>; }
export interface Payroll {
  employees: number; totalBasic: number; total: number; average: number; averageSaudi: number; averageNonSaudi: number; averageMale: number;
  averageFemale: number; withoutSalary: number; codes: string[]; byCode: Record<string, number>; departments: PayrollDept[]; bands: CountRow[];
}

export interface DeptHours { department: string; employees: number; hours: number; perEmployee: number; }
export interface LearningTalent {
  year: number; trainingHours: number; hoursPerEmployee: number; trainedEmployees: number; trainedPercent: number; mandatoryAssignments: number;
  mandatoryCompliance: number; hoursByDepartment: DeptHours[]; hoursTrend: MonthPoint[]; reviewName?: string; nineBox: number[];
  keyTalents: number; keyTalentsAtRisk: number; criticalPositions: number; successionCoverage: number; internalMoves: number;
}

export interface WorkforceRow {
  userId: number; code?: string; name: string; department?: string; nationality?: string | null; isDisabled: boolean; isSaudi: boolean;
}

/** Codes offered by the nationality picker (same list as the API). */
export const NATIONALITIES = [
  'SA', 'EG', 'IN', 'PK', 'BD', 'PH', 'YE', 'SD', 'JO', 'SY', 'LB', 'NP', 'LK', 'ID', 'ET', 'KE', 'UG',
  'MA', 'TN', 'DZ', 'IQ', 'PS', 'TR', 'AE', 'KW', 'BH', 'QA', 'OM', 'US', 'GB', 'CA', 'AU', 'FR', 'DE', 'ZA', 'NG', 'MY', 'CN',
];

/** Country name in the current language (Intl), falling back to the stored text. */
export function countryName(code: string | null | undefined, lang: string): string {
  if (!code) return '';
  if (code.length !== 2) return code;
  try {
    return new Intl.DisplayNames([lang === 'ar' ? 'ar' : 'en'], { type: 'region' }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

// ======================================================================= report builder

export type FieldType = 'Text' | 'Number' | 'Money' | 'Date' | 'Bool' | 'Enum';
export interface DatasetField { key: string; type: FieldType; options?: string[]; }
export interface Dataset { key: string; dateField?: string; fields: DatasetField[]; }

export type FilterOp =
  | 'eq' | 'neq' | 'contains' | 'notContains' | 'gt' | 'gte' | 'lt' | 'lte' | 'between' | 'in' | 'empty' | 'notEmpty' | 'true' | 'false' | 'lastDays';
export interface ReportFilter { field: string; op: FilterOp; value?: string | null; value2?: string | null; values?: string[]; }
export interface ReportGroup { field: string; grain?: 'day' | 'month' | 'quarter' | 'year' | null; }
export type AggFn = 'count' | 'countDistinct' | 'sum' | 'avg' | 'min' | 'max';
export interface ReportAggregate { field?: string | null; fn: AggFn; }
export interface ReportSort { key: string; desc: boolean; }
export type ChartType = 'none' | 'bar' | 'line' | 'pie';
export interface ReportConfig {
  dataset: string; fields: string[]; filters: ReportFilter[]; groupBy: ReportGroup[]; aggregates: ReportAggregate[]; sort: ReportSort[];
  limit: number; chart: { type: ChartType }; from?: string | null; to?: string | null;
}
export interface ReportColumn { key: string; field?: string; type: FieldType; fn?: AggFn; grain?: string; }
export interface ReportResult { columns: ReportColumn[]; rows: any[][]; total: number; truncated: boolean; }
export interface ReportDefinition {
  id: number; name: string; description?: string; dataset: string; config: ReportConfig; isShared: boolean; isMine: boolean;
  ownerName?: string; lastRunAt?: string; updatedAt: string;
}

/** Which operators a field type offers. */
export const OPS: Record<FieldType, FilterOp[]> = {
  Text: ['contains', 'eq', 'neq', 'notContains', 'in', 'empty', 'notEmpty'],
  Enum: ['eq', 'neq', 'in', 'empty', 'notEmpty'],
  Number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  Money: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  Date: ['between', 'lastDays', 'eq', 'gt', 'gte', 'lt', 'lte', 'empty', 'notEmpty'],
  Bool: ['true', 'false'],
};
export const NO_VALUE_OPS: FilterOp[] = ['empty', 'notEmpty', 'true', 'false'];
export const AGG_FNS: AggFn[] = ['count', 'countDistinct', 'sum', 'avg', 'min', 'max'];
export const GRAINS = ['month', 'quarter', 'year', 'day'] as const;

export const emptyConfig = (dataset = 'employees'): ReportConfig => ({
  dataset, fields: [], filters: [], groupBy: [], aggregates: [], sort: [], limit: 1000, chart: { type: 'none' }, from: null, to: null,
});

// ======================================================================= Power BI keys

export interface BiKey {
  id: number; name: string; prefix: string; datasets: string[]; createdAt: string; expiresAt?: string; lastUsedAt?: string; revokedAt?: string;
  createdByName?: string;
}

// ======================================================================= helpers

/** Saves a blob as a download. */
export function saveBlob(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 0);
}

export const bandTone = (b?: string | null): string =>
  b === 'Platinum' ? 'plat' : b === 'HighGreen' || b === 'MidGreen' || b === 'LowGreen' ? 'ok' : b === 'Red' ? 'bad' : '';

export const ymdToday = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The message of a failed file request (the API answers JSON in a blob). */
export async function blobErrorMessage(err: any): Promise<string> {
  try {
    const text = err?.error instanceof Blob ? await err.error.text() : '';
    const body = text ? JSON.parse(text) : null;
    return body?.message || body?.error || 'errorMsg.general';
  } catch {
    return 'errorMsg.general';
  }
}
