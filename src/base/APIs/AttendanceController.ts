import { BaseURL } from '../config/BaseURL';

export const AttendanceController = {
  getAttendanceHistory: `${BaseURL}/attendance/getAttendanceHistory`,
  getAllAttendanceHistory: `${BaseURL}/attendance/getAllAttendanceHistory`,
  GetMyTeamHistory: `${BaseURL}/attendance/GetMyTeamHistory`,
  MyTeamAttendance : `${BaseURL}/attendance/MyTeamAttendance`,
  AttendanceReport : `${BaseURL}/attendance/AttendanceReport`,
  GetAllAttendanceTracker: `${BaseURL}/attendance/GetAllAttendanceTracker`,
  checkStatus: `${BaseURL}/attendance/checkStatus`,
  checkInOut: `${BaseURL}/attendance/checkInOut`,
  exportToExcel: `${BaseURL}/attendance/ExportToExcel`,
};
