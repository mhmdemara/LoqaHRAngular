import { BaseURL } from '../config/BaseURL';

/** Monthly timesheets (LoqaHRAPI TimesheetController). Query: year, month. */
export const TimesheetController = {
  mine: `${BaseURL}/Timesheet/mine`,
  /** ?year&month&departmentCode&status=Open|Approved|Rejected */
  team: `${BaseURL}/Timesheet/team`,
  /** ?userId&year&month */
  employee: `${BaseURL}/Timesheet/employee`,
  /** body: { year, month, userIds, comment } */
  approve: `${BaseURL}/Timesheet/approve`,
  reject: `${BaseURL}/Timesheet/reject`,
  reopen: `${BaseURL}/Timesheet/reopen`,
};
