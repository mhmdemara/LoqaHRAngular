import { BaseURL } from '../config/BaseURL';

export const ReentryVisaController = {
  GetAll: `${BaseURL}/ExitVisa/getAllVisaRequests`,
  getbyid: `${BaseURL}/ExitVisa/GetById`,
};
