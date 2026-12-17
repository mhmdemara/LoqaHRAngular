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
  pendingChangeRequestId?: number | null;
}

/** Editable values (the asset number identifies the asset and is never changed). */
export interface AssetUpdateRequest {
  assetId: string;
  assetName: string;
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
  reason?: string | null;
}

export interface AssetChangeField {
  field: string;
  from?: string | null;
  to?: string | null;
}

export interface AssetChangeRequest {
  id: number;
  assetModelId: number;
  assetId: string;
  assetName: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  reason?: string | null;
  /** the approval of a newly created asset (not an edit) */
  isNewAsset?: boolean;
  userId: number;
  requesterName?: string | null;
  createdAt: string;
  approvedOn?: string | null;
  appliedAt?: string | null;
  erpStatus?: 'Pending' | 'Sent' | 'Failed' | 'Skipped' | null;
  erpError?: string | null;
  changes: AssetChangeField[];
  values: AssetUpdateRequest;
}

export interface AssetPendingApproval {
  stepId: number;
  workflowInstanceId: number;
  stepOrder: number;
  dueAt?: string | null;
  isOverdue: boolean;
  isDelegated: boolean;
  requesterName?: string | null;
  request?: AssetChangeRequest | null;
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
  'AssetChangeRequests',
];
