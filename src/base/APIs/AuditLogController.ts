import { BaseURL } from '../config/BaseURL';

/** Audit trail written by the API on every save (who changed what, old / new values). */
export const AuditLogController = {
  getAll: `${BaseURL}/AuditLog/getAll`,
  getById: `${BaseURL}/AuditLog/getById`,
  entityNames: `${BaseURL}/AuditLog/entityNames`,
};
