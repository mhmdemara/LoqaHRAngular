import { BaseURL } from '../config/BaseURL';

export const ClearanceController = {
  getUserRequests: `${BaseURL}/Clearance/getClearanceRequests`,
  getAllRequests: `${BaseURL}/Clearance/getAllClearanceRequests`,
  /** + /{id}: one clearance (end-of-service) request with its approval steps */
  getById: `${BaseURL}/Clearance/GetById`,
};
