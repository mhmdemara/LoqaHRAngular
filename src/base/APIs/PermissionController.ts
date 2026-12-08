import { BaseURL } from '../config/BaseURL';

export const PermissionController = {
  getPermissionRequests: `${BaseURL}/Permission/getPermissionRequests`,
  
  getAllExcuseRequests: `${BaseURL}/Permission/getAllExcuseRequests`,
  getById: `${BaseURL}/Permission/GetById`,
};
