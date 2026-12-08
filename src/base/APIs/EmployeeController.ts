import { BaseURL } from '../config/BaseURL';

export const EmployeeController = {
  getDropDownList: `${BaseURL}/Employee/getDropDownList`,
  getall: `${BaseURL}/Employee/getall`,
  GetMyTeam: `${BaseURL}/Employee/GetMyTeam`,
  UpdateProfile: `${BaseURL}/Employee/UpdateProfile`,
  getById: `${BaseURL}/Employee/getbyid`,
  getUserRoles: `${BaseURL}/Employee/getUserRoles`,
  create: `${BaseURL}/Employee/create`,
  update: `${BaseURL}/Employee/Update`,
  updateUserRoles: `${BaseURL}/Employee/UpdateUserRoles`,
  block: `${BaseURL}/Employee/block`,
  DeleteByUserID: `${BaseURL}/Device/DeleteByUserID`,
};