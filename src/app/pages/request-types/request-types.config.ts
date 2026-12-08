import { ExpenseTypeController } from 'src/base/APIs/ExpenseTypeController';
import { LeaveTypeController } from 'src/base/APIs/LeaveTypeController';
import { LoanTypeController } from 'src/base/APIs/LoanTypeController';
import { ResignationTypeController } from 'src/base/APIs/ResignationTypeController';
import { TrainingTypeController } from 'src/base/APIs/TrainingTypeController';
import { TravelTypeController } from 'src/base/APIs/TravelTypeController';

/**
 * Setup screens for the request types (leave, travel, training, resignation, loan, expense).
 * One list page + one add/edit dialog read this config, so a new type = one entry here,
 * one API file in src/base/APIs, a menu item and the translations.
 *
 * The limits below match the API validation (LoqaHR.Services/RequestTypes/*Repo.cs).
 * Labels: "requestTypes.fields.<key>"; page title: "nav.items.<navLabel>".
 */
export type RequestTypeKey = 'leave' | 'travel' | 'training' | 'resignation' | 'loan' | 'expense';

export type FieldKind = 'text' | 'number' | 'checkbox' | 'select';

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
  api: RequestTypeApi;
  /** "nav.items.<navLabel>" */
  navLabel: string;
  /** field that holds the display name (unique per company) */
  nameKey: string;
  fields: RequestTypeField[];
}

const NAME = (maxLength = 60): RequestTypeField => ({
  key: 'name',
  kind: 'text',
  required: true,
  maxLength,
  column: true,
});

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
    fields: [NAME(100)],
  },
  loan: {
    key: 'loan',
    api: LoanTypeController,
    navLabel: 'loanTypes',
    nameKey: 'name',
    fields: [NAME()],
  },
  expense: {
    key: 'expense',
    api: ExpenseTypeController,
    navLabel: 'expenseTypes',
    nameKey: 'name',
    fields: [NAME(), { key: 'isImgRequired', kind: 'checkbox', default: false, column: true }],
  },
};
