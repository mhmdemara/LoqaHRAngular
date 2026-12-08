import { BaseURL } from '../config/BaseURL';

export const CalendarController = {
  getAll: `${BaseURL}/Calendar/get`,
  getTeamSchedule: `${BaseURL}/Calendar/GetTeamSchedule`,
  GetByTeamManager : `${BaseURL}/Calendar/GetByTeamManager`,
  create: `${BaseURL}/Calendar/create`,
  getByID: `${BaseURL}/Calendar/getByID`,
  update: `${BaseURL}/Calendar/Update`,
};
