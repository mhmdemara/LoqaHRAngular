import { BaseURL } from '../config/BaseURL';

export const ExpenseTypeController = {
  getall: `${BaseURL}/ExpenseType/getall`,
  getbyid: `${BaseURL}/ExpenseType/getbyid`,
  create: `${BaseURL}/ExpenseType/create`,
  update: `${BaseURL}/ExpenseType/update`,
  delete: `${BaseURL}/ExpenseType/delete`,
};
