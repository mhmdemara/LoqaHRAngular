import { SelfServiceRequestsController as API } from 'src/base/APIs/SelfServiceRequestsController';

/**
 * ============================================================================
 *  HR "request on behalf of an employee"
 * ============================================================================
 * The backend create endpoints currently create the request for the LOGGED-IN user
 * only (no employee field in any Create* DTO). Until the API accepts an employee id,
 * the HR screens are read-only: "Add / Edit / Delete" stay disabled so a request is
 * never created under the HR user's own name by mistake.
 *
 * When the backend is ready:
 *   1. add the employee id to the Create / Update DTOs (JSON) and to the leave multipart form
 *   2. set `enabled: true` and put the property names the API expects below
 */
export const HR_ON_BEHALF = {
  enabled: true,
  /** property sent in JSON bodies */
  jsonField: 'userId',
  /** field sent in the leave multipart form */
  formField: 'UserId',
};

/**
 * Date format the API expects in the request bodies.
 * The Create / Update DTOs take dates as text, and the server parses them with a fixed format
 * ("2026-11-10" is rejected with "String ... was not recognized as a valid DateTime").
 * If the server expects another format, change it here (Angular DatePipe format).
 * A request type can override it with `dateFormat` (e.g. fields typed as DateTime need ISO).
 */
export const API_DATE_FORMAT = 'dd/MM/yyyy';

// ---------------------------------------------------------------------------- types

export type RequestTypeKey =
  | 'leave'
  | 'travel'
  | 'exitReentry'
  | 'resignation'
  | 'clearance'
  | 'permission'
  | 'letter'
  | 'attendanceCorrection'
  | 'overtime';

export type RequestMode = 'self' | 'hr';

export type FieldKind = 'date' | 'time' | 'select' | 'text' | 'textarea' | 'checkbox' | 'file';

export interface LookupItem {
  id: any;
  name: string;
  [k: string]: any;
}

export interface RequestField {
  /** form control name */
  key: string;
  /** i18n key */
  label: string;
  kind: FieldKind;
  required?: boolean;
  maxLength?: number;
  /** full row in the form grid */
  span?: boolean;
  /** select: url that returns LookupItem[] */
  lookupUrl?: string;
  /** select: property of the lookup item used as the value (default "id") */
  lookupValue?: string;
  lookupLabel?: string;
  /** select: fixed options (value + i18n key) */
  options?: { value: any; label: string }[];
  /** show the field only when this returns true (form value) */
  visibleIf?: (v: any) => boolean;
  /** required only when visible (and this returns true) */
  requiredIf?: (v: any, ctx: FormContext) => boolean;
  /**
   * edit mode: property names to read from the stored request, in order.
   * For selects, `recordName` is matched against the option names when no id is returned.
   */
  record?: string[];
  recordName?: string[];
  /** default value for new requests */
  default?: () => any;
}

export interface FormContext {
  lookups: Record<string, LookupItem[]>;
}

export interface RequestColumn {
  /** property names to read (first non-empty wins) */
  keys: string[];
  label: string;
  kind?: 'text' | 'date' | 'bool' | 'status';
}

export interface RequestTypeDef {
  key: RequestTypeKey;
  icon: string;
  /** i18n keys */
  title: string;
  hrTitle: string;
  api: {
    mine: string;
    all: string;
    create: string;
    update?: string;
    delete: string;
    getById?: string;
  };
  /** workflow target entity (WorkflowEntityRegistry name): the preview shows the approval steps */
  workflowEntity?: string;
  /** list endpoints use PageIndex / PageSize */
  paged?: boolean;
  /** create is sent as multipart/form-data */
  multipart?: boolean;
  canEdit: boolean;
  /** overrides API_DATE_FORMAT for this request type */
  dateFormat?: string;
  fields: RequestField[];
  columns: RequestColumn[];
  /** cross-field validation: returns an i18n error key or null */
  validate?: (v: any) => string | null;
  /** form value -> API body (dates already in the API date format, times as HH:mm; v.today is ISO yyyy-MM-dd) */
  toPayload: (v: any) => any;
}

// ---------------------------------------------------------------------------- helpers

const today = () => new Date();
const toMin = (t: string) => {
  const [h, m] = (t || '').split(':').map(Number);
  return h * 60 + (m || 0);
};
const endBeforeStart = (from: string, to: string) => !!from && !!to && new Date(to) < new Date(from);
/** parses "yyyy-MM-dd" or "dd/MM/yyyy" */
const parseDay = (s: string): number => {
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]);
  return NaN;
};
/** inclusive day count between two dates ("yyyy-MM-dd" or "dd/MM/yyyy") */
export const daysBetween = (from: string | null, to: string | null): number | null => {
  if (!from || !to) return null;
  const d = Math.round((parseDay(to) - parseDay(from)) / 86400000) + 1;
  return d > 0 ? d : null;
};

const STATUS_COL: RequestColumn = { keys: ['status', 'workflowState'], label: 'essRequests.col.status', kind: 'status' };
const CREATED_COL: RequestColumn = { keys: ['createdOn', 'createdAt'], label: 'essRequests.col.createdOn', kind: 'date' };
const WORKER_COLS: RequestColumn[] = [
  { keys: ['workerCodeID', 'workerCode'], label: 'essRequests.col.workerCode' },
  { keys: ['workerName', 'userName', 'UserName'], label: 'essRequests.col.workerName' },
];
export const HR_ONLY_COLUMNS = WORKER_COLS;

const comments = (key = 'comments', max = 300): RequestField => ({
  key,
  label: 'essRequests.f.comments',
  kind: 'textarea',
  maxLength: max,
  span: true,
  record: [key, 'comments', 'notes'],
});

// ---------------------------------------------------------------------------- the 7 request types

export const REQUEST_TYPES: RequestTypeDef[] = [
  // 1) Leaves -------------------------------------------------------------------
  {
    key: 'leave',
    workflowEntity: 'LeaveRequests',
    icon: 'beach',
    title: 'essRequests.types.leave',
    hrTitle: 'essRequests.hrTypes.leave',
    api: API.leave,
    paged: true,
    multipart: true,
    canEdit: false, // the API has no update endpoint for leaves
    fields: [
      { key: 'leaveType', label: 'essRequests.f.leaveType', kind: 'select', required: true, span: true, lookupUrl: API.leave.types },
      { key: 'fromDate', label: 'essRequests.f.fromDate', kind: 'date', required: true, default: today },
      { key: 'toDate', label: 'essRequests.f.toDate', kind: 'date', required: true, default: today },
      {
        key: 'document',
        label: 'essRequests.f.attachment',
        kind: 'file',
        span: true,
        // required when the selected leave type says so (LeaveTypeModel.isImgRequired)
        requiredIf: (v, ctx) => !!ctx.lookups['leaveType']?.find((t) => t.id === v.leaveType)?.['isImgRequired'],
      },
      comments(),
    ],
    columns: [
      { keys: ['leaveType', 'leaveTypeName'], label: 'essRequests.f.leaveType' },
      { keys: ['fromDate'], label: 'essRequests.f.fromDate', kind: 'date' },
      { keys: ['toDate'], label: 'essRequests.f.toDate', kind: 'date' },
      { keys: ['deductedDays', 'totalAcualDays', 'totalDays'], label: 'essRequests.col.days' },
      STATUS_COL,
      CREATED_COL,
    ],
    validate: (v) => (endBeforeStart(v.fromDate, v.toDate) ? 'essRequests.err.endBeforeStart' : null),
    toPayload: (v) => ({
      FromDate: v.fromDate,
      ToDate: v.toDate,
      LeaveType: v.leaveType,
      Comments: v.comments ?? '',
      DocumentURL: v.document ?? null,
    }),
  },

  // 2) Business trips -----------------------------------------------------------
  {
    key: 'travel',
    workflowEntity: 'TravelRequests',
    icon: 'plane',
    title: 'essRequests.types.travel',
    hrTitle: 'essRequests.hrTypes.travel',
    api: API.travel,
    canEdit: true,
    fields: [
      {
        key: 'travelToID',
        label: 'essRequests.f.travelTo',
        kind: 'select',
        required: true,
        span: true,
        lookupUrl: API.travel.types,
        record: ['travelToID', 'travelToId'],
        recordName: ['travelTo', 'travelToName'],
      },
      { key: 'travelDate', label: 'essRequests.f.travelDate', kind: 'date', required: true, default: today },
      { key: 'travelToDate', label: 'essRequests.f.travelToDate', kind: 'date', required: true, default: today },
      { key: 'ticketReservation', label: 'essRequests.f.ticketReservation', kind: 'checkbox' },
      { key: 'houseReservation', label: 'essRequests.f.houseReservation', kind: 'checkbox' },
      comments(),
    ],
    columns: [
      { keys: ['travelTo', 'travelToName'], label: 'essRequests.f.travelTo' },
      { keys: ['travelDate'], label: 'essRequests.f.travelDate', kind: 'date' },
      { keys: ['travelToDate'], label: 'essRequests.f.travelToDate', kind: 'date' },
      { keys: ['travelDays'], label: 'essRequests.col.days' },
      STATUS_COL,
      CREATED_COL,
    ],
    validate: (v) => (endBeforeStart(v.travelDate, v.travelToDate) ? 'essRequests.err.endBeforeStart' : null),
    toPayload: (v) => ({
      travelDate: v.travelDate,
      travelToDate: v.travelToDate,
      travelDays: daysBetween(v.travelDate, v.travelToDate),
      travelToID: v.travelToID,
      ticketReservation: !!v.ticketReservation,
      houseReservation: !!v.houseReservation,
      comments: v.comments ?? '',
    }),
  },

  // 3) Exit & re-entry ------------------------------------------------------------
  {
    key: 'exitReentry',
    workflowEntity: 'VisaExitRequests',
    icon: 'plane-departure',
    title: 'essRequests.types.exitReentry',
    hrTitle: 'essRequests.hrTypes.exitReentry',
    api: API.exitReentry,
    canEdit: true,
    fields: [
      {
        key: 'exitVisaType',
        label: 'essRequests.f.exitVisaType',
        kind: 'select',
        required: true,
        span: true,
        options: [
          { value: 'ReentryVisa', label: 'essRequests.visa.ReentryVisa' },
          { value: 'FinalExit', label: 'essRequests.visa.FinalExit' },
        ],
        default: () => 'ReentryVisa',
      },
      { key: 'fromDate', label: 'essRequests.f.fromDate', kind: 'date', required: true, default: today },
      {
        key: 'toDate',
        label: 'essRequests.f.returnDate',
        kind: 'date',
        visibleIf: (v) => v.exitVisaType !== 'FinalExit',
        requiredIf: (v) => v.exitVisaType !== 'FinalExit',
        default: today,
      },
      {
        // optional: the vacation the trip belongs to (leave type ERP code)
        key: 'vacationCodeId',
        label: 'essRequests.f.vacationCode',
        kind: 'select',
        lookupUrl: API.leave.types,
        lookupValue: 'erpCode',
        visibleIf: (v) => v.exitVisaType !== 'FinalExit',
      },
      { key: 'forPublicHolidy', label: 'essRequests.f.forPublicHoliday', kind: 'checkbox', span: true },
      comments('notes'),
    ],
    columns: [
      { keys: ['exitVisaType', 'visaType'], label: 'essRequests.f.exitVisaType' },
      { keys: ['fromDate'], label: 'essRequests.f.fromDate', kind: 'date' },
      { keys: ['toDate'], label: 'essRequests.f.returnDate', kind: 'date' },
      { keys: ['notes'], label: 'essRequests.f.comments' },
      STATUS_COL,
    ],
    validate: (v) =>
      v.exitVisaType !== 'FinalExit' && endBeforeStart(v.fromDate, v.toDate) ? 'essRequests.err.endBeforeStart' : null,
    toPayload: (v) => ({
      fromDate: v.fromDate,
      toDate: v.exitVisaType === 'FinalExit' ? null : v.toDate,
      notes: v.notes ?? '',
      vacationCodeId: v.exitVisaType === 'FinalExit' ? null : v.vacationCodeId || null,
      exitVisaType: v.exitVisaType,
      forPublicHolidy: !!v.forPublicHolidy,
      eosTransCodeId: null, // no lookup endpoint in the API yet
    }),
  },

  // 4) Resignation ------------------------------------------------------------------
  {
    key: 'resignation',
    workflowEntity: 'ResignationRequests',
    icon: 'door-exit',
    title: 'essRequests.types.resignation',
    hrTitle: 'essRequests.hrTypes.resignation',
    api: API.resignation,
    canEdit: true,
    fields: [
      {
        key: 'resignationTypeID',
        label: 'essRequests.f.resignationType',
        kind: 'select',
        required: true,
        lookupUrl: API.resignation.types,
        record: ['resignationTypeID', 'resignationTypeId'],
        recordName: ['resignationType', 'resignationTypeName'],
      },
      { key: 'lastWorkingDate', label: 'essRequests.f.lastWorkingDate', kind: 'date', required: true },
      comments(),
    ],
    columns: [
      { keys: ['resignationType', 'resignationTypeName'], label: 'essRequests.f.resignationType' },
      { keys: ['lastWorkingDate'], label: 'essRequests.f.lastWorkingDate', kind: 'date' },
      { keys: ['comments'], label: 'essRequests.f.comments' },
      STATUS_COL,
    ],
    toPayload: (v) => ({
      lastWorkingDate: v.lastWorkingDate,
      resignationTypeID: v.resignationTypeID,
      comments: v.comments ?? '',
    }),
  },

  // 5) Clearance ----------------------------------------------------------------------
  {
    key: 'clearance',
    workflowEntity: 'ClearanceRequests',
    icon: 'clipboard-check',
    title: 'essRequests.types.clearance',
    hrTitle: 'essRequests.hrTypes.clearance',
    api: API.clearance,
    canEdit: true,
    fields: [
      { key: 'transDate', label: 'essRequests.f.clearanceDate', kind: 'date', required: true, default: today },
      {
        key: 'eosTransCodeId',
        label: 'essRequests.EOSNum',
        kind: 'select',
        required: true,
        lookupUrl: API.resignation.all,
        lookupValue: 'id',
        lookupLabel: 'workerName',
        record: ['eosTransCodeId', 'id'],
        recordName: ['workerName'],
      },
     
      comments('notes'),
    ],
    columns: [
      { keys: ['transDate'], label: 'essRequests.f.clearanceDate', kind: 'date' },
      { keys: ['workerName', 'workerName'], label: 'essRequests.f.EOSNum' },
      { keys: ['notes'], label: 'essRequests.comments' },
      STATUS_COL,
    ],
    toPayload: (v) => ({
      transDate: v.transDate,
      eosTransCodeId: v.eosTransCodeId?.toString() ?? 'Clearance',
      notes: v.notes ?? '',
    }),
  },

  // 6) Permission (excuse) --------------------------------------------------------------
  {
    key: 'permission',
    workflowEntity: 'PermissionRequests',
    icon: 'clock-hour-4',
    title: 'essRequests.types.permission',
    hrTitle: 'essRequests.hrTypes.permission',
    api: API.permission,
    canEdit: true,
    fields: [
      {
        key: 'permissionTypeID',
        label: 'essRequests.f.permissionType',
        kind: 'select',
        required: true,
        lookupUrl: API.permission.types,
        record: ['permissionTypeID', 'permissionTypeId'],
        recordName: ['permissionType', 'permissionTypeName'],
      },
      { key: 'transDate', label: 'essRequests.f.date', kind: 'date', required: true, default: today },
      { key: 'fromTime', label: 'essRequests.f.fromTime', kind: 'time', required: true },
      { key: 'toTime', label: 'essRequests.f.toTime', kind: 'time', required: true },
      comments(),
    ],
    columns: [
      { keys: ['permissionType', 'permissionTypeName'], label: 'essRequests.f.permissionType' },
      { keys: ['transDate'], label: 'essRequests.f.date', kind: 'date' },
      { keys: ['fromTime'], label: 'essRequests.f.fromTime' },
      { keys: ['toTime'], label: 'essRequests.f.toTime' },
      { keys: ['duration'], label: 'essRequests.col.duration' },
      STATUS_COL,
    ],
    validate: (v) =>
      v.fromTime && v.toTime && toMin(v.toTime) <= toMin(v.fromTime) ? 'essRequests.err.timeOrder' : null,
    toPayload: (v) => ({
      transDate: v.transDate,
      fromTime: v.fromTime,
      toTime: v.toTime,
      permissionTypeID: v.permissionTypeID,
      comments: v.comments ?? '',
    }),
  },

  // 7) Introduction letter (add + delete only) --------------------------------------------
  {
    key: 'letter',
    icon: 'mail-opened',
    title: 'essRequests.types.letter',
    hrTitle: 'essRequests.hrTypes.letter',
    api: API.letter,
    canEdit: false,
    dateFormat: 'yyyy-MM-dd', // transDate is a DateTime in the API (JSON needs ISO)
    fields: [
      { key: 'letterTypeId', label: 'essRequests.f.letterType', kind: 'select', required: true, span: true, lookupUrl: API.letter.types },
      { key: 'toWhom', label: 'essRequests.f.toWhom', kind: 'text', required: true, maxLength: 120, span: true },
      { key: 'withSalary', label: 'essRequests.f.withSalary', kind: 'checkbox', span: true },
    ],
    columns: [
      { keys: ['letterTypeName', 'letterType'], label: 'essRequests.f.letterType' },
      { keys: ['toWhom'], label: 'essRequests.f.toWhom' },
      { keys: ['withSalary'], label: 'essRequests.f.withSalary', kind: 'bool' },
      { keys: ['transDate'], label: 'essRequests.col.requestDate', kind: 'date' },
      STATUS_COL,
    ],
    toPayload: (v) => ({
      id: 0,
      transDate: v.today,
      toWhom: v.toWhom,
      letterTypeId: v.letterTypeId,
      withSalary: !!v.withSalary,
    }),
  },
  // 8) Punch correction (forgot / wrong check-in or check-out) ----------------------------
  {
    key: 'attendanceCorrection',
    workflowEntity: 'AttendanceCorrections',
    icon: 'fingerprint',
    title: 'essRequests.types.attendanceCorrection',
    hrTitle: 'essRequests.hrTypes.attendanceCorrection',
    api: API.attendanceCorrection,
    canEdit: false, // cancel and submit again
    dateFormat: 'yyyy-MM-dd',
    fields: [
      { key: 'attendanceDate', label: 'essRequests.f.date', kind: 'date', required: true, default: today, span: true },
      { key: 'checkIn', label: 'essRequests.f.checkIn', kind: 'time' },
      { key: 'checkOut', label: 'essRequests.f.checkOut', kind: 'time' },
      { key: 'checkOutNextDay', label: 'essRequests.f.checkOutNextDay', kind: 'checkbox', span: true, visibleIf: (v) => !!v.checkOut },
      { key: 'reason', label: 'essRequests.f.reason', kind: 'textarea', required: true, maxLength: 300, span: true },
    ],
    columns: [
      { keys: ['attendanceDate'], label: 'essRequests.f.date', kind: 'date' },
      { keys: ['originalCheckIn'], label: 'essRequests.col.recordedIn' },
      { keys: ['originalCheckOut'], label: 'essRequests.col.recordedOut' },
      { keys: ['checkIn'], label: 'essRequests.f.checkIn' },
      { keys: ['checkOut'], label: 'essRequests.f.checkOut' },
      { keys: ['reason'], label: 'essRequests.f.reason' },
      STATUS_COL,
      CREATED_COL,
    ],
    validate: (v) => {
      if (!v.checkIn && !v.checkOut) return 'essRequests.err.inOrOut';
      if (v.checkIn && v.checkOut && !v.checkOutNextDay && toMin(v.checkOut) <= toMin(v.checkIn)) return 'essRequests.err.timeOrderNextDay';
      return null;
    },
    toPayload: (v) => ({
      attendanceDate: v.attendanceDate,
      checkIn: v.checkIn || null,
      checkOut: v.checkOut || null,
      checkOutNextDay: !!v.checkOut && !!v.checkOutNextDay,
      reason: v.reason ?? '',
    }),
  },

  // 9) Overtime / on-call --------------------------------------------------------------------
  {
    key: 'overtime',
    workflowEntity: 'OvertimeRequests',
    icon: 'clock-plus',
    title: 'essRequests.types.overtime',
    hrTitle: 'essRequests.hrTypes.overtime',
    api: API.overtime,
    canEdit: false,
    dateFormat: 'yyyy-MM-dd',
    fields: [
      {
        key: 'kind',
        label: 'essRequests.f.overtimeKind',
        kind: 'select',
        required: true,
        default: () => 'Overtime',
        options: [
          { value: 'Overtime', label: 'essRequests.otKind.Overtime' },
          { value: 'OnCall', label: 'essRequests.otKind.OnCall' },
        ],
      },
      { key: 'workDate', label: 'essRequests.f.date', kind: 'date', required: true, default: today },
      { key: 'fromTime', label: 'essRequests.f.fromTime', kind: 'time', required: true },
      { key: 'toTime', label: 'essRequests.f.toTime', kind: 'time', required: true },
      { key: 'endsNextDay', label: 'essRequests.f.endsNextDay', kind: 'checkbox', span: true },
      { key: 'reason', label: 'essRequests.f.reason', kind: 'textarea', required: true, maxLength: 300, span: true },
    ],
    columns: [
      { keys: ['kind'], label: 'essRequests.f.overtimeKind' },
      { keys: ['workDate'], label: 'essRequests.f.date', kind: 'date' },
      { keys: ['fromTime'], label: 'essRequests.f.fromTime' },
      { keys: ['toTime'], label: 'essRequests.f.toTime' },
      { keys: ['duration'], label: 'essRequests.col.duration' },
      STATUS_COL,
      CREATED_COL,
    ],
    validate: (v) =>
      v.fromTime && v.toTime && !v.endsNextDay && toMin(v.toTime) <= toMin(v.fromTime) ? 'essRequests.err.timeOrderNextDay' : null,
    toPayload: (v) => ({
      kind: v.kind,
      workDate: v.workDate,
      fromTime: v.fromTime,
      toTime: v.toTime,
      endsNextDay: !!v.endsNextDay,
      reason: v.reason ?? '',
    }),
  },
];

export const requestType = (key: string): RequestTypeDef | undefined => REQUEST_TYPES.find((t) => t.key === key);

/**
 * A request can still be edited / deleted while it is open.
 * Final states (approved, rejected, canceled, completed) are locked; the API has the last word.
 */
export function isOpenRequest(row: any): boolean {
  const s = String(row?.status ?? row?.workflowState ?? '').toLowerCase();
  if (!s || s.includes('pending') || s.includes('draft') || s.includes('submit') || s.includes('new')) return true;
  return !/(approv|reject|cancel|complet|closed|integrat)/.test(s);
}
