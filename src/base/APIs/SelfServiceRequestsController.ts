import { BaseURL } from '../config/BaseURL';

/**
 * Endpoints for the self-service request screens (src/app/pages/ess-requests).
 * Taken from https://essapi.mzayasoft.com/swagger/v1/swagger.json
 *
 * - "mine"  : requests of the logged-in user
 * - "all"   : every employee's requests (HR)
 * - create / update / delete : the delete body is the request id (int)
 */
export const SelfServiceRequestsController = {
  leave: {
    mine: `${BaseURL}/Leave/getLeaveRequests`,
    all: `${BaseURL}/Leave/getAllLeaveRequests`,
    /** multipart/form-data: FromDate, ToDate, LeaveType, Comments, DocumentURL (file) */
    create: `${BaseURL}/Leave/CreateLeaveWithAttach`,
    delete: `${BaseURL}/Leave/deleteLeaveRequest`,
    types: `${BaseURL}/Leave/getLeaveTypes`,
    // no update endpoint in the API
  },
  travel: {
    mine: `${BaseURL}/Travel/getTravelRequests`,
    all: `${BaseURL}/Travel/getAllTravelRequests`,
    getById: `${BaseURL}/Travel/GetById`,
    create: `${BaseURL}/Travel/createTravelRequest`,
    update: `${BaseURL}/Travel/UpdateTravelRequest`,
    delete: `${BaseURL}/Travel/deleteTravelRequest`,
    types: `${BaseURL}/Travel/getTravelTypes`,
  },
  exitReentry: {
    mine: `${BaseURL}/ExitVisa/getVisaRequests`,
    all: `${BaseURL}/ExitVisa/getAllVisaRequests`,
    getById: `${BaseURL}/ExitVisa/GetById`,
    create: `${BaseURL}/ExitVisa/createVisaRequest`,
    update: `${BaseURL}/ExitVisa/UpdateVisaRequest`,
    delete: `${BaseURL}/ExitVisa/deleteVisaRequest`,
  },
  resignation: {
    mine: `${BaseURL}/Resignation/getResignationRequests`,
    all: `${BaseURL}/Resignation/getAllResignationRequests`,
    getById: `${BaseURL}/Resignation/GetById`,
    getByUser: `${BaseURL}/Resignation/GetByUser`,
    create: `${BaseURL}/Resignation/createResignationRequest`,
    update: `${BaseURL}/Resignation/UpdateResignationRequest`,
    delete: `${BaseURL}/Resignation/deleteResignationRequest`,
    types: `${BaseURL}/Resignation/getResignationTypes`,
  },
  clearance: {
    mine: `${BaseURL}/Clearance/getClearanceRequests`,
    all: `${BaseURL}/Clearance/getAllClearanceRequests`,
    getById: `${BaseURL}/Clearance/GetById`,
    create: `${BaseURL}/Clearance/createClearanceRequest`,
    update: `${BaseURL}/Clearance/UpdateClearanceRequest`,
    delete: `${BaseURL}/Clearance/deleteClearanceRequest`,
  },
  permission: {
    mine: `${BaseURL}/Permission/getPermissionRequests`,
    all: `${BaseURL}/Permission/getAllExcuseRequests`,
    getById: `${BaseURL}/Permission/GetById`,
    create: `${BaseURL}/Permission/createPermissionRequest`,
    update: `${BaseURL}/Permission/UpdatePermissionRequest`,
    delete: `${BaseURL}/Permission/deletePermissionRequest`,
    types: `${BaseURL}/Permission/getPermissionTypes`,
  },
  letter: {
    mine: `${BaseURL}/EmploymentCertificate/getall`,
    all: `${BaseURL}/EmploymentCertificate/GetAllByAdmin`,
    create: `${BaseURL}/EmploymentCertificate/create`,
    delete: `${BaseURL}/EmploymentCertificate/delete`,
    types: `${BaseURL}/EmploymentCertificate/getlettertype`,
  },
  attendanceCorrection: {
    mine: `${BaseURL}/AttendanceCorrection/getMine`,
    all: `${BaseURL}/AttendanceCorrection/getAll`,
    create: `${BaseURL}/AttendanceCorrection/create`,
    delete: `${BaseURL}/AttendanceCorrection/delete`,
  },
  overtime: {
    mine: `${BaseURL}/Overtime/getMine`,
    all: `${BaseURL}/Overtime/getAll`,
    create: `${BaseURL}/Overtime/create`,
    delete: `${BaseURL}/Overtime/delete`,
  },
  /** employees for the HR picker; query: _serch */
  employees: `${BaseURL}/Employee/getDropDownList`,
};
