/** Mirrors ESSDataAccess.Enum.WorkflowState (backend). */
export enum WorkflowState {
  NotSubmitted = 0,
  Submitted = 1,
  PendingApproval = 2,
  Approved = 4,
  Completed = 8,
  Rejected = 11,
  Canceled = 12,
  Skipped = 13,
}
