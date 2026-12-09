import { BaseURL } from '../config/BaseURL';

/** Per-company settings (LoqaHRAPI CompanySettingsController). Company admins only. */
export const CompanySettingsController = {
  /** Every setting: { groups, settings: [{ key, group, kind, value, default, isCustom, hasValue, min, max, options }] } */
  get: `${BaseURL}/CompanySettings/get`,
  /** { values: { key: value }, reset: [key] } — 200 with isSuccess=false and data=[{ key, message }] on errors */
  save: `${BaseURL}/CompanySettings/save`,
  /** Signs in to Dynamics 365 with the saved ERP settings */
  testErp: `${BaseURL}/CompanySettings/testErp`,
};
