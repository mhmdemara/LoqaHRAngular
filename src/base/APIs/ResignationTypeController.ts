import { BaseURL } from '../config/BaseURL';

export const ResignationTypeController = {
  getall: `${BaseURL}/ResignationType/getall`,
  getbyid: `${BaseURL}/ResignationType/getbyid`,
  create: `${BaseURL}/ResignationType/create`,
  update: `${BaseURL}/ResignationType/update`,
  delete: `${BaseURL}/ResignationType/delete`,
};
