// Approval delegation models (mirror of ESSDtos.Workflow delegation DTOs). JSON is camelCase.

export type DelegationState = 'Active' | 'Scheduled' | 'Expired' | 'Revoked';

export interface WorkflowDelegation {
  id: number;
  delegatorUserId: number;
  delegatorName: string;
  delegateUserId: number;
  delegateName: string;
  fromDate: string;
  toDate: string;
  targetEntity?: string | null;
  targetEntityName?: string | null;
  includeRoleTasks: boolean;
  reason?: string | null;
  isActive: boolean;
  state: DelegationState;
  createdAt: string;
  revokedAt?: string | null;
  actionsCount: number;
}

export interface MyDelegations {
  given: WorkflowDelegation[];
  received: WorkflowDelegation[];
}

export interface UserLookup {
  id: number;
  name: string;
  code?: string;
  jobName?: string;
}

export interface TargetEntity {
  name: string;
  displayName: string;
}

/** Translation key of a workflow request type (TargetEntity), e.g. workflow.targetEntities.LeaveRequests */
export const targetEntityKey = (name: string | null | undefined) =>
  name ? 'workflow.targetEntities.' + name : 'workflow.delegation.allRequests';
