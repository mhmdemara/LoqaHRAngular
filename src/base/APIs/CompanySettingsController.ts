import { BaseURL } from '../config/BaseURL';

/** Per-company settings (HRAPI CompanySettingsController). Company admins only. */
export const CompanySettingsController = {
  /** Every setting: { groups, settings: [{ key, group, kind, value, default, isCustom, hasValue, min, max, options }] } */
  get: `${BaseURL}/CompanySettings/get`,
  /** { values: { key: value }, reset: [key] } — 200 with isSuccess=false and data=[{ key, message }] on errors */
  save: `${BaseURL}/CompanySettings/save`,
  /** Signs in to Dynamics 365 with the saved ERP settings */
  testErp: `${BaseURL}/CompanySettings/testErp`,
  /** { items: [{ key, ok, count, route, optional }], done, total } */
  setupChecklist: `${BaseURL}/CompanySettings/setupChecklist`,
  /** GET / POST { companyName, from, smtpServer, port, userName, password (write only), emailCC, enableSsl } */
  emailServer: `${BaseURL}/CompanySettings/emailServer`,
  /** sends a test e-mail to the signed-in user */
  testEmail: `${BaseURL}/CompanySettings/testEmail`,
};
