import { BaseURL } from '../config/BaseURL';

/**
 * Fixed assets (HRAPI AssetController). D365 is the master; corrections of the non-financial fields are saved
 * directly on the asset, flagged and sent to D365 by the outbox. The approval workflow "Assets" runs for a new
 * asset and again when its branch changes.
 */
export const AssetController = {
  /** ?email= (assets of that employee) &SearchProperty &Classification &Priority &NeedsErpUpdate &WorkflowStatus &PageIndex &PageSize */
  getAll: `${BaseURL}/Asset/GetAll`,
  /** /{assetId} */
  getById: `${BaseURL}/Asset/GetById`,
  /** body AssetUpdateRequest (admin / ITSupport): saved directly */
  update: `${BaseURL}/Asset/update`,
  /** branches an asset can be in (D365 codes) */
  branches: `${BaseURL}/Asset/branches`,
  /** ?approverEmail &pageIndex &pageSize */
  pendingApproval: `${BaseURL}/Asset/pendingApproval`,
  classifications: `${BaseURL}/Asset/classifications`,
  syncFromErp: `${BaseURL}/Asset/syncFromErp`,
};

/** D365 outbox: approved requests / edited assets waiting to be sent (admin, HR, ITSupport). */
export const ErpSyncController = {
  /** ?Status &TargetEntity &PageIndex &PageSize */
  getAll: `${BaseURL}/ErpSync/GetAll`,
  summary: `${BaseURL}/ErpSync/summary`,
  /** /{id} */
  retry: `${BaseURL}/ErpSync/retry`,
  /** /{id} */
  skip: `${BaseURL}/ErpSync/skip`,
  /** body { targetEntity, entityId } */
  enqueue: `${BaseURL}/ErpSync/enqueue`,
  runNow: `${BaseURL}/ErpSync/runNow`,
};
