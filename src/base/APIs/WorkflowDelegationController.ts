import { BaseURL } from '../config/BaseURL';

export const WorkflowDelegationController = {
  getMyDelegations: `${BaseURL}/WorkflowDelegation/getMyDelegations`,
  getAll: `${BaseURL}/WorkflowDelegation/getAll`,
  create: `${BaseURL}/WorkflowDelegation/create`,
  revoke: (id: number) => `${BaseURL}/WorkflowDelegation/revoke/${id}`,
  searchUsers: `${BaseURL}/WorkflowDelegation/searchUsers`,
};
