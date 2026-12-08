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
