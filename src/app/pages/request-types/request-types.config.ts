import { EmployeeDocumentTypeController, ProbationCriterionController, SalaryCodeController } from 'src/base/APIs/EmployeeRecordsController';
import { ExpenseTypeController } from 'src/base/APIs/ExpenseTypeController';
import { LeaveTypeController } from 'src/base/APIs/LeaveTypeController';
import { LoanTypeController } from 'src/base/APIs/LoanTypeController';
import { ResignationTypeController } from 'src/base/APIs/ResignationTypeController';
import { TrainingTypeController } from 'src/base/APIs/TrainingTypeController';
import { TravelTypeController } from 'src/base/APIs/TravelTypeController';
import {
  BusinessUnitController,
  DepartmentController,
  HolidayController,
  JobPositionController,
} from 'src/base/APIs/OrganizationController';
import { EmployeeController } from 'src/base/APIs/EmployeeController';

/**
 * Setup screens for the request types (leave, travel, training, resignation, loan, expense)
 * and the company structure (departments, business units, job positions, holidays).
 * One list page + one add/edit dialog read this config, so a new type = one entry here,
 * one API file in src/base/APIs, a menu item and the translations.
 *
 * The limits below match the API validation (HR.Services/RequestTypes/*Repo.cs).
 * Labels: "requestTypes.fields.<key>"; page title: "nav.items.<navLabel>".
 */
export type RequestTypeKey =
  | 'leave' | 'travel' | 'training' | 'resignation' | 'loan' | 'expense'
  | 'department' | 'businessUnit' | 'position' | 'holiday'
  | 'documentType' | 'probationCriterion' | 'salaryCode';

/** display = a column only (computed by the API, e.g. employee count), never in the form */
export type FieldKind = 'text' | 'number' | 'checkbox' | 'select' | 'date' | 'display';

export interface RequestTypeField {
  /** property name in the API JSON (camelCase) */
  key: string;
  kind: FieldKind;
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  /** value for a new row */
  default?: any;
  /** select options: value + translation key */
  options?: { value: any; label: string }[];
  /** select options loaded from the API: GET url -> [{ id, <optionLabelKey> }] */
  optionsUrl?: string;
  /** label property of the loaded options (default "name") */
  optionLabelKey?: string;
  /** loaded options: leave out the row being edited (e.g. a department can't be its own parent) */
  excludeSelf?: boolean;
  /** the list shows this property instead of the value (e.g. parentId -> parentName) */
  displayKey?: string;
  /** shown as a column in the list (checkbox -> yes / no) */
  column?: boolean;
  /** hint under the field ("requestTypes.hints.<key>") */
  hint?: boolean;
}

export interface RequestTypeApi {
  getall: string;
  getbyid: string;
  create: string;
  update: string;
  delete: string;
}

export interface RequestTypeDef {
  key: RequestTypeKey;
  /** list order: by this property (default nameKey) */
  sortKey?: string;
  api: RequestTypeApi;
  /** "nav.items.<navLabel>" */
  navLabel: string;
  /** field that holds the display name (shown in the delete confirmation) */
  nameKey: string;
  /** field that must be unique in the company (default nameKey) */
  uniqueKey?: string;
  fields: RequestTypeField[];
}

const NAME = (maxLength = 60): RequestTypeField => ({
  key: 'name',
  kind: 'text',
  required: true,
  maxLength,
  column: true,
});

const CODE: RequestTypeField = { key: 'code', kind: 'text', required: true, maxLength: 60, column: true, hint: true };

export const GENDER_OPTIONS = [
  { value: 'All', label: 'requestTypes.gender.All' },
  { value: 'Male', label: 'requestTypes.gender.Male' },
  { value: 'Female', label: 'requestTypes.gender.Female' },
];

export const REQUEST_TYPES: Record<RequestTypeKey, RequestTypeDef> = {
  leave: {
    key: 'leave',
    api: LeaveTypeController,
    navLabel: 'leaveTypes',
    nameKey: 'name',
    fields: [
      NAME(),
      { key: 'days', kind: 'number', required: true, min: 0, max: 365, default: 0, column: true },
      { key: 'payEvery', kind: 'number', required: true, min: 0, max: 100, default: 0, column: true, hint: true },
      { key: 'takeAfter', kind: 'number', required: true, min: 0, max: 3650, default: 0, hint: true },
      { key: 'gender', kind: 'select', required: true, default: 'All', options: GENDER_OPTIONS, column: true },
      { key: 'erpCode', kind: 'text', maxLength: 60, default: '' },
      { key: 'isImgRequired', kind: 'checkbox', default: false, column: true },
      { key: 'workingDaysOnly', kind: 'checkbox', default: false, column: true },
      { key: 'dependsOnWorkingDays', kind: 'checkbox', default: false },
    ],
  },
  travel: {
    key: 'travel',
    api: TravelTypeController,
    navLabel: 'travelTypes',
    nameKey: 'travelTo',
    fields: [
      { key: 'travelTo', kind: 'text', required: true, maxLength: 60, column: true },
      { key: 'travelToERPCode', kind: 'text', maxLength: 20, default: '', column: true },
    ],
  },
  training: {
    key: 'training',
    api: TrainingTypeController,
    navLabel: 'trainingTypes',
    nameKey: 'name',
    fields: [NAME()],
  },
  resignation: {
    key: 'resignation',
    api: ResignationTypeController,
    navLabel: 'resignationTypes',
    nameKey: 'name',
    // erpCode = D365 end-of-service type: approved resignations are sent to D365 as EOS requests
    fields: [NAME(100), { key: 'erpCode', kind: 'text', maxLength: 20, default: '', column: true }],
  },
  loan: {
    key: 'loan',
    api: LoanTypeController,
    navLabel: 'loanTypes',
    nameKey: 'name',
    // erpCode = D365 loan payroll code: approved loans are sent to D365
    fields: [NAME(), { key: 'erpCode', kind: 'text', maxLength: 20, default: '', column: true }],
  },
  expense: {
    key: 'expense',
    api: ExpenseTypeController,
    navLabel: 'expenseTypes',
    nameKey: 'name',
    fields: [NAME(), { key: 'isImgRequired', kind: 'checkbox', default: false, column: true }],
  },

  // ---------------------------------------------------------------- company structure
  // employees are linked by code (AppUser.DepartmentCode / BusinessUnitCode, as the ERP sends them)

  department: {
    key: 'department',
    uniqueKey: 'code',
    api: DepartmentController,
    navLabel: 'departments',
    nameKey: 'name',
    fields: [
      NAME(120),
      CODE,
      { key: 'parentId', kind: 'select', optionsUrl: DepartmentController.getall, excludeSelf: true, displayKey: 'parentName', column: true },
      { key: 'businessUnitId', kind: 'select', optionsUrl: BusinessUnitController.getall, displayKey: 'businessUnitName', column: true },
      { key: 'managerUserId', kind: 'select', optionsUrl: EmployeeController.getDropDownList, displayKey: 'managerName', column: true },
      { key: 'costCenterCode', kind: 'text', maxLength: 60, default: '' },
      { key: 'description', kind: 'text', maxLength: 300, default: '' },
      { key: 'employeeCount', kind: 'display', column: true },
      { key: 'isActive', kind: 'checkbox', default: true, column: true },
    ],
  },
  businessUnit: {
    key: 'businessUnit',
    uniqueKey: 'code',
    api: BusinessUnitController,
    navLabel: 'businessUnits',
    nameKey: 'name',
    fields: [
      NAME(120),
      CODE,
      { key: 'managerUserId', kind: 'select', optionsUrl: EmployeeController.getDropDownList, displayKey: 'managerName', column: true },
      { key: 'description', kind: 'text', maxLength: 300, default: '' },
      { key: 'employeeCount', kind: 'display', column: true },
      { key: 'isActive', kind: 'checkbox', default: true, column: true },
    ],
  },
  position: {
    key: 'position',
    uniqueKey: 'code',
    api: JobPositionController,
    navLabel: 'jobPositions',
    nameKey: 'title',
    fields: [
      { key: 'title', kind: 'text', required: true, maxLength: 120, column: true },
      CODE,
      { key: 'departmentId', kind: 'select', optionsUrl: DepartmentController.getall, displayKey: 'departmentName', column: true },
      { key: 'reportsToId', kind: 'select', optionsUrl: JobPositionController.getall, optionLabelKey: 'title', excludeSelf: true, displayKey: 'reportsToTitle' },
      { key: 'grade', kind: 'text', maxLength: 40, default: '', column: true },
      { key: 'headcount', kind: 'number', required: true, min: 0, max: 10000, default: 1, column: true, hint: true },
      { key: 'filled', kind: 'display', column: true },
      { key: 'vacant', kind: 'display', column: true },
      { key: 'isActive', kind: 'checkbox', default: true },
    ],
  },
  holiday: {
    key: 'holiday',
    uniqueKey: 'date',
    api: HolidayController,
    navLabel: 'holidays',
    nameKey: 'name',
    sortKey: 'date',
    fields: [
      { key: 'date', kind: 'date', required: true, column: true },
      NAME(120),
    ],
  },
  documentType: {
    key: 'documentType',
    api: EmployeeDocumentTypeController,
    navLabel: 'documentTypes',
    nameKey: 'name',
    fields: [
      NAME(100),
      { key: 'requiresExpiry', kind: 'checkbox', default: true, column: true },
      { key: 'alertDaysBefore', kind: 'number', required: true, min: 0, max: 365, default: 30, column: true, hint: true },
      { key: 'isMandatory', kind: 'checkbox', default: false, column: true, hint: true },
      { key: 'isProfessionalLicense', kind: 'checkbox', default: false, column: true, hint: true },
      { key: 'isActive', kind: 'checkbox', default: true, column: true },
    ],
  },
  probationCriterion: {
    key: 'probationCriterion',
    api: ProbationCriterionController,
    navLabel: 'probationCriteria',
    nameKey: 'name',
    sortKey: 'sortOrder',
    fields: [
      NAME(100),
      { key: 'description', kind: 'text', maxLength: 300, default: '' },
      { key: 'weight', kind: 'number', required: true, min: 1, max: 100, default: 1, column: true, hint: true },
      { key: 'sortOrder', kind: 'number', min: 0, max: 999, default: 0, column: true },
      { key: 'isActive', kind: 'checkbox', default: true, column: true },
    ],
  },
  salaryCode: {
    // basic salary + allowances used in the salary details of contracts; one code is the basic salary
    key: 'salaryCode',
    api: SalaryCodeController,
    navLabel: 'salaryCodes',
    nameKey: 'name',
    uniqueKey: 'code',
    sortKey: 'sortOrder',
    fields: [
      { key: 'code', kind: 'text', required: true, maxLength: 20, column: true },
      NAME(100),
      { key: 'isBasic', kind: 'checkbox', default: false, column: true, hint: true },
      { key: 'sortOrder', kind: 'number', min: 0, max: 999, default: 10, column: true },
      { key: 'isActive', kind: 'checkbox', default: true, column: true },
      { key: 'contractsCount', kind: 'display', column: true },
    ],
  },
};
