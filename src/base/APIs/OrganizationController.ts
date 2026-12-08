import { BaseURL } from '../config/BaseURL';

/** Company structure (LoqaHRAPI: Department, BusinessUnit, JobPosition, Holiday, Organization). */
export const DepartmentController = {
  getall: `${BaseURL}/Department/getAll`,
  getbyid: `${BaseURL}/Department/getById`,
  create: `${BaseURL}/Department/create`,
  update: `${BaseURL}/Department/update`,
  delete: `${BaseURL}/Department/delete`,
};

export const BusinessUnitController = {
  getall: `${BaseURL}/BusinessUnit/getAll`,
  getbyid: `${BaseURL}/BusinessUnit/getById`,
  create: `${BaseURL}/BusinessUnit/create`,
  update: `${BaseURL}/BusinessUnit/update`,
  delete: `${BaseURL}/BusinessUnit/delete`,
};

export const JobPositionController = {
  getall: `${BaseURL}/JobPosition/getAll`,
  getbyid: `${BaseURL}/JobPosition/getAll`,
  create: `${BaseURL}/JobPosition/create`,
  update: `${BaseURL}/JobPosition/update`,
  delete: `${BaseURL}/JobPosition/delete`,
};

export const HolidayController = {
  getall: `${BaseURL}/Holiday/getAll`,
  getbyid: `${BaseURL}/Holiday/getAll`,
  create: `${BaseURL}/Holiday/create`,
  update: `${BaseURL}/Holiday/update`,
  delete: `${BaseURL}/Holiday/delete`,
};

export const OrganizationController = {
  chart: `${BaseURL}/Organization/chart`,
};
