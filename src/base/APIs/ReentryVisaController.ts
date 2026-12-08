import { BaseURL } from '../config/BaseURL';

export const ReentryVisaController = {
  GetAll: `${BaseURL}/ExitVisa/getAllVisaRequests`,
  GetUserRequest: `${BaseURL}/ExitVisa/getAllLeaveRequests`,
  GetType: `${BaseURL}/ExitVisa/getLeaveTypes`,
  getbyid: `${BaseURL}/ExitVisa/GetById`,
};
