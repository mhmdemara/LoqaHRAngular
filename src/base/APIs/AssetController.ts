import { BaseURL } from '../config/BaseURL';

/**
 * Fixed assets (HRAPI AssetController). D365 is the master; edits of the non-financial fields go through
 * the approval workflow "AssetChangeRequests" and are sent to D365 after the final approval.
 */
export const AssetController = {
  /** ?email= (assets of that employee) &SearchProperty &Classification &Priority &PageIndex &PageSize */
  getAll: `${BaseURL}/Asset/GetAll`,
  /** /{assetId} */
  getById: `${BaseURL}/Asset/GetById`,
  /** body AssetUpdateRequest (admin / ITSupport) */
  requestUpdate: `${BaseURL}/Asset/requestUpdate`,
  /** /{id} */
  cancelRequest: `${BaseURL}/Asset/cancelRequest`,
  /** ?assetId &status */
  changeRequests: `${BaseURL}/Asset/changeRequests`,
  /** ?approverEmail &pageIndex &pageSize */
  pendingApproval: `${BaseURL}/Asset/pendingApproval`,
  classifications: `${BaseURL}/Asset/classifications`,
  syncFromErp: `${BaseURL}/Asset/syncFromErp`,
};

/** D365 outbox: approved requests / asset changes waiting to be sent (admin, HR, ITSupport). */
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
