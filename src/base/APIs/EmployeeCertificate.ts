import { BaseURL } from '../config/BaseURL';

export const EmployeeCertificate = {
  GetAll: `${BaseURL}/EmploymentCertificate/getall`,
  GetAllByAdmin: `${BaseURL}/EmploymentCertificate/GetAllByAdmin`,
  getPendding: `${BaseURL}/EmploymentCertificate/getPendding`,
  getById: `${BaseURL}/EmploymentCertificate/GetById`,
};
