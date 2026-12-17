export type AssetPriority = 'None' | 'Low' | 'Medium' | 'High' | 'Critical';
export const ASSET_PRIORITIES: AssetPriority[] = ['None', 'Low', 'Medium', 'High', 'Critical'];

export interface Asset {
  id: number;
  assetId: string;
  assetName: string;
  branchCode?: string;
  location?: string;
  barcode?: string;
  roomNumber?: string;
  serialNum?: string;
  modelYear?: string;
  model?: string;
  make?: string;
  workerName?: string;
  workerCode?: string | null;
  assetType?: string;
  assetGroup?: string;
  departmentCode?: string;
  businessUnitCode?: string;
  acquisitionDate?: string;
  classification?: string | null;
  classificationName?: string | null;
  priority?: AssetPriority | null;
  expectedDeliveryDate?: string | null;
  /** Edited here and not in D365 yet. */
  needsErpUpdate?: boolean;
  valuesUpdatedAt?: string | null;
  valuesUpdatedByName?: string | null;
  erpUpdatedAt?: string | null;
  erpStatus?: ErpOutboxStatus | null;
  erpError?: string | null;
  /** Approval of the asset (new asset / branch change); null = never sent for approval. */
  workflowStatus?: AssetWorkflowStatus | null;
  workflowReason?: AssetWorkflowReason;
  previousBranchCode?: string | null;
}

export type AssetWorkflowStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
export type AssetWorkflowReason = 'None' | 'NewAsset' | 'BranchChanged';

/** Corrected values, saved directly on the asset (the asset number identifies it and is never changed). */
export interface AssetUpdateRequest {
  assetId: string;
  assetName: string;
  /** D365 branch code; a change sends the asset for approval again. */
  branchCode?: string | null;
  location?: string | null;
  roomNumber?: string | null;
  barcode?: string | null;
  serialNum?: string | null;
  make?: string | null;
  model?: string | null;
  modelYear?: string | null;
  workerCode?: string | null;
  classification?: string | null;
  priority: AssetPriority;
  expectedDeliveryDate?: string | null;
}

/** An approval step waiting for the approver: a new asset or an asset moved to another branch. */
export interface AssetPendingApproval {
  stepId: number;
  workflowInstanceId: number;
  stepOrder: number;
  dueAt?: string | null;
  isOverdue: boolean;
  isDelegated: boolean;
  requesterName?: string | null;
  createdAt?: string | null;
  asset?: Asset | null;
}

export interface AssetBranch {
  code: string;
  name: string;
}

export interface AssetClassification {
  code: string;
  name: string;
}

export type ErpOutboxStatus = 'Pending' | 'Sent' | 'Failed' | 'Skipped';

export interface ErpOutboxRow {
  id: number;
  targetEntity: string;
  entityId: number;
  status: ErpOutboxStatus;
  attempts: number;
  nextAttemptAt: string;
  sentAt?: string | null;
  lastError?: string | null;
  erpReference?: string | null;
  createdAt: string;
}

export const ERP_ENTITIES = [
  'LeaveRequests',
  'LoanRequests',
  'ResignationRequests',
  'BankInstallationRequests',
  'ClearanceRequests',
  'TravelRequests',
  'Assets',
];
