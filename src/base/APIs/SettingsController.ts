import { BaseURL } from "../config/BaseURL";

export const SettingsController = {
  getBasicSettings: `${BaseURL}/settings/getBasicSettings`,
  getSMSSettings: `${BaseURL}/settings/getSMSSettings`,
  getDashboardSettings: `${BaseURL}/settings/getDashboardSettings`,
  getMobileAppSettings: `${BaseURL}/settings/getMobileAppSettings`,
  getPaypalSettings: `${BaseURL}/settings/getPaypalSettings`,
};