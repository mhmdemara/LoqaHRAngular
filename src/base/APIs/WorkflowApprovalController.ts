import { BaseURL } from '../config/BaseURL';

export const WorkflowApprovalController = {
  pendingForApprove: `${BaseURL}/WorkflowApproval/pendingForApprove`,
  allPendingRequests: `${BaseURL}/WorkflowApproval/allPendingRequests`,
  
  inactiveApproval: `${BaseURL}/WorkflowApproval/inactivePendingApproval`,
  getApprovedTrans: `${BaseURL}/WorkflowApproval/getApprovedTrans`,
  approveStep: `${BaseURL}/WorkflowApproval/approveStep`,
  rejectStep: `${BaseURL}/WorkflowApproval/rejectStep`,
};



