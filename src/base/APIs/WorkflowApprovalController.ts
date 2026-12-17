import { BaseURL } from '../config/BaseURL';

export const WorkflowApprovalController = {
  pendingForApprove: `${BaseURL}/WorkflowApproval/pendingForApprove`,
  allPendingRequests: `${BaseURL}/WorkflowApproval/allPendingRequests`,
  
  inactiveApproval: `${BaseURL}/WorkflowApproval/inactivePendingApproval`,
  getApprovedTrans: `${BaseURL}/WorkflowApproval/getApprovedTrans`,
  approveStep: `${BaseURL}/WorkflowApproval/approveStep`,
  rejectStep: `${BaseURL}/WorkflowApproval/rejectStep`,
  /** HR / admin: move pending steps to another approver */
  reassignStep: `${BaseURL}/WorkflowApproval/reassignStep`,
  reassignSteps: `${BaseURL}/WorkflowApproval/reassignSteps`,
  /** body { stepInstanceId, newAssigneeUserId, reason }: the approver forwards his own waiting step */
  forwardStep: `${BaseURL}/WorkflowApproval/forwardStep`,
  /** ?entity=&id= : done, waiting and expected approval steps of a request */
  requestSteps: `${BaseURL}/WorkflowApproval/requestSteps`,
  /** approve / reject several waiting steps: { stepInstanceIds, action, comment } */
  bulkAction: `${BaseURL}/WorkflowApproval/bulkAction`,
  /** ?scope=mine|all|inactive : request types, employees, approvers in the list */
  filterOptions: `${BaseURL}/WorkflowApproval/filterOptions`,
};



