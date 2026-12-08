import { BaseURL } from '../config/BaseURL';

export const LeaveController = {
  getLeaveRequests: `${BaseURL}/Leave/getLeaveRequests`,
  CancelLeaveRequest: `${BaseURL}/Leave/CancelLeaveRequest`,
  deleteLeaveRequest: `${BaseURL}/Leave/deleteLeaveRequest`,
  getAllLeaveRequests: `${BaseURL}/Leave/getAllLeaveRequests`,
  getVacationBalance: `${BaseURL}/Leave/getVacationBalance`,
  getLeaveTypes: `${BaseURL}/Leave/getLeaveTypes`,
  getLeaveByManager: `${BaseURL}/Leave/getLeaveByManager`,
  getbyid: `${BaseURL}/Leave/getbyid`,
};
