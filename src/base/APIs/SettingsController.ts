import { BaseURL } from "../config/BaseURL";

export const SettingsController = {
  getBasicSettings: `${BaseURL}/settings/getBasicSettings`,
  getDashboardSettings: `${BaseURL}/settings/getDashboardSettings`,
  getMobileAppSettings: `${BaseURL}/settings/getMobileAppSettings`,
  getPaypalSettings: `${BaseURL}/settings/getPaypalSettings`,
};