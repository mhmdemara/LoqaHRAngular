import { BaseURL } from '../config/BaseURL';

export const LoanTypeController = {
  getall: `${BaseURL}/LoanType/getall`,
  getbyid: `${BaseURL}/LoanType/getbyid`,
  create: `${BaseURL}/LoanType/create`,
  update: `${BaseURL}/LoanType/update`,
  delete: `${BaseURL}/LoanType/delete`,
};
