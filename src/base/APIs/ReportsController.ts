import { BaseURL } from '../config/BaseURL';

/** Phase 3 reports, report builder and Power BI keys (LoqaHRAPI ReportsController). */
const base = `${BaseURL}/Reports`;
export const ReportsController = {
  headcount: `${base}/headcount`,
  turnover: `${base}/turnover`,
  nitaqat: `${base}/nitaqat`,
  payroll: `${base}/payroll`,
  learningTalent: `${base}/learningTalent`,
  workforce: `${base}/workforce`,
  saveWorkforce: `${base}/saveWorkforce`,
  workforceTemplate: `${base}/workforceTemplate`,
  importWorkforce: `${base}/importWorkforce`,
  datasets: `${base}/datasets`,
  preview: `${base}/preview`,
  saved: `${base}/saved`,
  get: `${base}/get`,
  save: `${base}/save`,
  delete: `${base}/delete`,
  run: `${base}/run`,
  export: `${base}/export`,
  exportConfig: `${base}/exportConfig`,
  biKeys: `${base}/biKeys`,
  createBiKey: `${base}/createBiKey`,
  revokeBiKey: `${base}/revokeBiKey`,
  /** Power BI feed (anonymous, X-Api-Key) */
  biFeed: `${BaseURL}/bi`,
};
