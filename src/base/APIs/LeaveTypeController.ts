import { BaseURL } from '../config/BaseURL';

export const LeaveTypeController = {
  getall: `${BaseURL}/LeaveType/getall`,
  getbyid: `${BaseURL}/LeaveType/getbyid`,
  create: `${BaseURL}/LeaveType/create`,
  update: `${BaseURL}/LeaveType/update`,
  delete: `${BaseURL}/LeaveType/delete`,
};
