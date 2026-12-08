import { BaseURL } from '../config/BaseURL';

export const ExpensesController = {
  getAll: `${BaseURL}/expense/getExpenseRequests`,
  getById : `${BaseURL}/expense/GetById`,
};