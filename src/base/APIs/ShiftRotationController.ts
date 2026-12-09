import { BaseURL } from '../config/BaseURL';

/** Shift templates, rotations, assignments and roster (LoqaHRAPI ShiftRotationController). Times "HH:mm", dates "yyyy-MM-dd". */
export const ShiftRotationController = {
  templates: `${BaseURL}/ShiftRotation/templates`,
  saveTemplate: `${BaseURL}/ShiftRotation/saveTemplate`,
  deleteTemplate: `${BaseURL}/ShiftRotation/deleteTemplate`,
  rotations: `${BaseURL}/ShiftRotation/rotations`,
  saveRotation: `${BaseURL}/ShiftRotation/saveRotation`,
  deleteRotation: `${BaseURL}/ShiftRotation/deleteRotation`,
  /** ?rotationId&userId&activeOnly */
  assignments: `${BaseURL}/ShiftRotation/assignments`,
  saveAssignment: `${BaseURL}/ShiftRotation/saveAssignment`,
  /** body { id, endDate } */
  endAssignment: `${BaseURL}/ShiftRotation/endAssignment`,
  deleteAssignment: `${BaseURL}/ShiftRotation/deleteAssignment`,
  /** ?from&to&departmentCode&rotationId */
  roster: `${BaseURL}/ShiftRotation/roster`,
};
