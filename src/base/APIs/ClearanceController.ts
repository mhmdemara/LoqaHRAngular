import { BaseURL } from '../config/BaseURL';

export const ClearanceController = {
  getUserRequests: `${BaseURL}/Clearance/getClearanceRequests`,
  getAllRequests: `${BaseURL}/Clearance/getAllClearanceRequests`,
  getById: `${BaseURL}/Travel/getTravelRequests`,
};
