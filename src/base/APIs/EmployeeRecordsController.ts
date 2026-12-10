import { BaseURL } from '../config/BaseURL';

/** Document types setup (generic request-types screen). */
export const EmployeeDocumentTypeController = {
  getall: `${BaseURL}/EmployeeDocumentType/getall`,
  getbyid: `${BaseURL}/EmployeeDocumentType/getbyid`,
  create: `${BaseURL}/EmployeeDocumentType/create`,
  update: `${BaseURL}/EmployeeDocumentType/update`,
  delete: `${BaseURL}/EmployeeDocumentType/delete`,
};

/** Probation evaluation criteria setup (generic request-types screen). */
export const ProbationCriterionController = {
  getall: `${BaseURL}/ProbationCriterion/getall`,
  getbyid: `${BaseURL}/ProbationCriterion/getbyid`,
  create: `${BaseURL}/ProbationCriterion/create`,
  update: `${BaseURL}/ProbationCriterion/update`,
  delete: `${BaseURL}/ProbationCriterion/delete`,
};

/** Employee documents and contracts (LoqaHRAPI EmployeeRecordsController). Dates "yyyy-MM-dd". */
export const EmployeeRecordsController = {
  /** ?userId&typeId&state&search */
  documents: `${BaseURL}/EmployeeRecords/documents`,
  myDocuments: `${BaseURL}/EmployeeRecords/myDocuments`,
  missingDocuments: `${BaseURL}/EmployeeRecords/missingDocuments`,
  documentsSummary: `${BaseURL}/EmployeeRecords/documentsSummary`,
  saveDocument: `${BaseURL}/EmployeeRecords/saveDocument`,
  deleteDocument: `${BaseURL}/EmployeeRecords/deleteDocument`,
  /** form: id, file */
  uploadDocumentFile: `${BaseURL}/EmployeeRecords/uploadDocumentFile`,
  /** ?userId&status&endingWithinDays&search */
  contracts: `${BaseURL}/EmployeeRecords/contracts`,
  myContracts: `${BaseURL}/EmployeeRecords/myContracts`,
  saveContract: `${BaseURL}/EmployeeRecords/saveContract`,
  renewContract: `${BaseURL}/EmployeeRecords/renewContract`,
  /** Excel template (GET) and import (POST multipart: file, apply=false|true) */
  contractsTemplate: `${BaseURL}/EmployeeRecords/contractsTemplate`,
  importContracts: `${BaseURL}/EmployeeRecords/importContracts`,
  endContract: `${BaseURL}/EmployeeRecords/endContract`,
  deleteContract: `${BaseURL}/EmployeeRecords/deleteContract`,
  uploadContractFile: `${BaseURL}/EmployeeRecords/uploadContractFile`,
  file: (fileId: number) => `${BaseURL}/EmployeeRecords/file/${fileId}`,
};

/** Probation (LoqaHRAPI ProbationController). */
export const ProbationController = {
  /** ?status&endingWithinDays */
  list: `${BaseURL}/Probation/list`,
  /** ?id */
  getById: `${BaseURL}/Probation/getById`,
  mine: `${BaseURL}/Probation/mine`,
  start: `${BaseURL}/Probation/start`,
  evaluate: `${BaseURL}/Probation/evaluate`,
  cancelEvaluation: `${BaseURL}/Probation/cancelEvaluation`,
  delete: `${BaseURL}/Probation/delete`,
};

/** Promotions, terminations, rehires (LoqaHRAPI EmployeeActionController). */
export const EmployeeActionController = {
  /** ?kind&status&userId */
  list: `${BaseURL}/EmployeeAction/list`,
  /** ?userId */
  employeeJob: `${BaseURL}/EmployeeAction/employeeJob`,
  create: `${BaseURL}/EmployeeAction/create`,
  cancel: `${BaseURL}/EmployeeAction/cancel`,
};

/** Leaving employees (LoqaHRAPI ExitController). */
export const ExitController = {
  /** ?includePast */
  leavers: `${BaseURL}/Exit/leavers`,
  /** ?status */
  interviews: `${BaseURL}/Exit/interviews`,
  myInterview: `${BaseURL}/Exit/myInterview`,
  submitInterview: `${BaseURL}/Exit/submitInterview`,
  skipInterview: `${BaseURL}/Exit/skipInterview`,
  /** ?userId */
  handover: `${BaseURL}/Exit/handover`,
  myHandover: `${BaseURL}/Exit/myHandover`,
  saveHandover: `${BaseURL}/Exit/saveHandover`,
  setHandoverStatus: `${BaseURL}/Exit/setHandoverStatus`,
  deleteHandover: `${BaseURL}/Exit/deleteHandover`,
};

/** Provisioning requests (LoqaHRAPI ProvisioningController). */
export const ProvisioningController = {
  /** ?status */
  requests: `${BaseURL}/Provisioning/requests`,
  /** ?openOnly */
  myItems: `${BaseURL}/Provisioning/myItems`,
  create: `${BaseURL}/Provisioning/create`,
  cancel: `${BaseURL}/Provisioning/cancel`,
  updateItem: `${BaseURL}/Provisioning/updateItem`,
};

/** Salary codes (basic salary, allowances) used in contract salary details (generic request-types screen). */
export const SalaryCodeController = {
  getall: `${BaseURL}/SalaryCode/getall`,
  getbyid: `${BaseURL}/SalaryCode/getbyid`,
  create: `${BaseURL}/SalaryCode/create`,
  update: `${BaseURL}/SalaryCode/update`,
  delete: `${BaseURL}/SalaryCode/delete`,
};
