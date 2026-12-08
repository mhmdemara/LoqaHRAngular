import { BaseURL } from '../config/BaseURL';

export const AccountController = {
  getAllUsers: `${BaseURL}/Account/getAllUsers`,
  getAllRoles: `${BaseURL}/Account/getAllRoles`,
  getById: `${BaseURL}/Account/getUserById`,
  update: `${BaseURL}/Account/UpdateUser`,

};
