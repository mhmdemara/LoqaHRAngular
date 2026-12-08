export interface ShiftTemplate {
  id: number;
  name: string;
  code?: string;
  startTime: string;
  endTime: string;
  endsNextDay: boolean;
  graceMinutes: number;
  flexMinutes: number;
  autoCheckOutTime?: string;
  color?: string;
  isActive: boolean;
  durationMinutes: number;
  usedInRotations: number;
}

export interface ShiftRotation {
  id: number;
  name: string;
  description?: string;
  cycleDays: number;
  isActive: boolean;
  days: (number | null)[];
  pattern: string;
  workingDays: number;
  activeAssignments: number;
}

export interface ShiftAssignment {
  id: number;
  userId: number;
  workerCode?: string;
  workerName?: string;
  departmentCode?: string;
  rotationId: number;
  rotationName?: string;
  startDate: string;
  endDate?: string;
  startDay: number;
  generatedUntil?: string;
  isActive: boolean;
}

export interface RosterCell {
  date: string;
  shift?: string;
  code?: string;
  color?: string;
  isOff: boolean;
  isNight: boolean;
  fromRotation: boolean;
}

export interface RosterRow {
  userId: number;
  workerCode?: string;
  workerName?: string;
  departmentCode?: string;
  rotationName?: string;
  days: RosterCell[];
}

/** Date -> "yyyy-MM-dd" (local) */
export const ymd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** "2026-12-08T00:00:00" -> "2026-12-08" */
export const day = (iso?: string | null): string => (iso || '').substring(0, 10);

export const addDays = (value: string, n: number): string => {
  const [y, m, d] = value.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
};

/** 495 -> "8:15" */
export const hm = (minutes: number): string => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

/** readable text colour on a background */
export const textOn = (hex?: string): string => {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return 'inherit';
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1b1b1b' : '#ffffff';
};

export const SHIFT_COLORS = ['#1E88E5', '#43A047', '#FB8C00', '#8E24AA', '#3949AB', '#00897B', '#E53935', '#6D4C41'];
