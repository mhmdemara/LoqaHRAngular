import { BaseURL } from '../config/BaseURL';

/**
 * Attendance deductions / additions to payroll (LoqaHRAPI AttendancePayrollController, HR only):
 * pay codes (D365 transaction types), rules, and the monthly payroll sent to D365.
 */
export const AttendancePayrollController = {
  payCodes: `${BaseURL}/AttendancePayroll/payCodes`,
  savePayCode: `${BaseURL}/AttendancePayroll/savePayCode`,
  /** body: id */
  deletePayCode: `${BaseURL}/AttendancePayroll/deletePayCode`,
  rules: `${BaseURL}/AttendancePayroll/rules`,
  saveRule: `${BaseURL}/AttendancePayroll/saveRule`,
  /** body: id */
  deleteRule: `${BaseURL}/AttendancePayroll/deleteRule`,
  /** ?year */
  runs: `${BaseURL}/AttendancePayroll/runs`,
  /** ?id */
  run: `${BaseURL}/AttendancePayroll/run`,
  /** ?lineId */
  lineEvents: `${BaseURL}/AttendancePayroll/lineEvents`,
  /** body { year, month, notes } */
  generate: `${BaseURL}/AttendancePayroll/generate`,
  /** body { id, amount, isExcluded, notes } */
  updateLine: `${BaseURL}/AttendancePayroll/updateLine`,
  /** body { id } */
  approve: `${BaseURL}/AttendancePayroll/approve`,
  /** body { id } */
  reopen: `${BaseURL}/AttendancePayroll/reopen`,
  /** body { id } */
  deleteRun: `${BaseURL}/AttendancePayroll/deleteRun`,
  /** body { id, activate } */
  send: `${BaseURL}/AttendancePayroll/send`,
};
