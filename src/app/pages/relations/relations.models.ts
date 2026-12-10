/** Employee relations models (LoqaHRAPI LoqaHR.Dtos.EmployeeRelations). Enums travel as their names. */
import { PerfPerson } from '../performance/performance.models';

export type ViolationCategory = 'WorkHours' | 'WorkOrganization' | 'Conduct' | 'Other';
export type PenaltyType = 'Warning' | 'WagePercent' | 'WageDays' | 'Suspension' | 'DenyPromotion' | 'DismissalWithAward' | 'DismissalWithoutAward';
export type CaseSource = 'Manager' | 'Hr' | 'Complaint' | 'Attendance';
export type CaseStatus = 'Reported' | 'UnderInvestigation' | 'Decided' | 'Dismissed';
export type Outcome = 'NoViolation' | 'Penalty';
export type PenaltyStatus = 'Active' | 'UnderAppeal' | 'Cancelled';
export type PayrollStatus = 'NotApplicable' | 'Pending' | 'Sent';
export type AppealStatus = 'Submitted' | 'Upheld' | 'Modified' | 'Accepted' | 'Withdrawn';
export type ComplaintCategory = 'Manager' | 'Colleague' | 'Harassment' | 'Discrimination' | 'Workload' | 'Pay' | 'Safety' | 'Other';
export type ComplaintStatus = 'Submitted' | 'InReview' | 'Resolved' | 'Rejected' | 'Escalated' | 'Withdrawn';
export type PolicyStatus = 'Draft' | 'Published' | 'Archived';
export type LetterType = 'AttentionNotice' | 'InvestigationSummons' | 'PenaltyNotice' | 'Warning' | 'General';
export type SignedDocumentType = 'Letter' | 'Policy';

export const CATEGORIES: ViolationCategory[] = ['WorkHours', 'WorkOrganization', 'Conduct', 'Other'];
export const PENALTY_TYPES: PenaltyType[] = ['Warning', 'WagePercent', 'WageDays', 'Suspension', 'DenyPromotion', 'DismissalWithAward', 'DismissalWithoutAward'];
export const CASE_STATUSES: CaseStatus[] = ['Reported', 'UnderInvestigation', 'Decided', 'Dismissed'];
export const COMPLAINT_CATEGORIES: ComplaintCategory[] = ['Manager', 'Colleague', 'Harassment', 'Discrimination', 'Workload', 'Pay', 'Safety', 'Other'];
export const COMPLAINT_STATUSES: ComplaintStatus[] = ['Submitted', 'InReview', 'Resolved', 'Rejected', 'Escalated', 'Withdrawn'];
export const LETTER_TYPES: LetterType[] = ['AttentionNotice', 'InvestigationSummons', 'PenaltyNotice', 'Warning', 'General'];
export const needsValue = (t?: PenaltyType | null) => t === 'WagePercent' || t === 'WageDays' || t === 'Suspension';
export const PLACEHOLDERS = ['EmployeeName', 'EmployeeCode', 'JobTitle', 'Department', 'Date', 'CompanyName', 'CaseNumber', 'IncidentDate', 'Violation',
  'SessionDate', 'SessionLocation', 'Penalty', 'PenaltyNumber', 'Occurrence', 'AppealDays'];

export interface PenaltyStep { occurrence: number; penaltyType: PenaltyType; value: number; }
export interface Violation {
  id: number; code: string; name: string; description?: string; category: ViolationCategory; isActive: boolean; sortOrder: number;
  steps: PenaltyStep[]; casesCount: number;
}
export interface LetterTemplate { id: number; type: LetterType; name: string; subject: string; body: string; requiresSignature: boolean; isActive: boolean; }
export interface ErFile { id: number; fileName: string; sizeBytes: number; uploadedAt: string; }
export interface ErSession { id: number; sessionAt: string; location?: string; attendees?: string; minutes?: string; employeeAttended: boolean; }
export interface ErSignature { signedAt: string; documentHash: string; ipAddress?: string; channel: string; isValid: boolean; }
export interface ErLetter {
  id: number; letterNumber: string; type: LetterType; employee: PerfPerson; caseId?: number; caseNumber?: string; penaltyId?: number;
  subject: string; body: string; issuedByName?: string; issuedAt: string; requiresSignature: boolean; readAt?: string; signedAt?: string;
  refusedAt?: string; refusalNote?: string; signature?: ErSignature;
}
export interface ErAppeal {
  id: number; penaltyId: number; penaltyNumber: string; employee: PerfPerson; reason: string; status: AppealStatus; submittedAt: string;
  decisionNote?: string; decidedAt?: string; oldPenaltyType?: PenaltyType; oldValue?: number; penaltyType: PenaltyType; value: number; violationName?: string;
}
export interface ErPenalty {
  id: number; penaltyNumber: string; caseId: number; caseNumber: string; employee: PerfPerson; violationName?: string; occurrence: number;
  penaltyType: PenaltyType; value: number; dailyWage: number; deductionAmount: number; effectiveDate: string; expiresOn: string; status: PenaltyStatus;
  isExpired: boolean; payrollStatus: PayrollStatus; payrollPeriod?: string; payrollSentAt?: string; cancelReason?: string; appealDeadline: string;
  canAppeal: boolean; appeal?: ErAppeal;
}
export interface ErCase {
  id: number; caseNumber: string; employee: PerfPerson; violationId?: number; violationCode?: string; violationName?: string; incidentDate: string;
  source: CaseSource; reportedByName?: string; reportedAt: string; description: string; status: CaseStatus; investigatorId?: number;
  investigatorName?: string; investigationStartedAt?: string; employeeStatement?: string; statementAt?: string; outcome?: Outcome; decisionNote?: string;
  decidedAt?: string; complaintId?: number; sessions: ErSession[]; files: ErFile[]; letters: ErLetter[]; penalty?: ErPenalty;
  daysSinceIncident: number; canManage: boolean; canDecide: boolean;
}
export interface PenaltySuggestion {
  occurrence: number; penaltyType?: PenaltyType; value?: number; dailyWage: number; deductionAmount: number; previous: ErPenalty[];
  monthDeductionDays: number; maxMonthlyDeductionDays: number;
}
export interface ErComplaint {
  id: number; complaintNumber: string; employee?: PerfPerson; isAnonymous: boolean; category: ComplaintCategory; subject: string; details: string;
  againstUserId?: number; againstName?: string; status: ComplaintStatus; assignedTo?: number; assignedName?: string; response?: string;
  submittedAt: string; closedAt?: string; caseId?: number; caseNumber?: string; isMine: boolean;
}
export interface ErPolicy {
  id: number; title: string; category?: string; content: string; fileId?: number; fileName?: string; version: number; status: PolicyStatus;
  publishedAt?: string; requiresAcknowledgement: boolean; requiresSignature: boolean; departmentCodes: string[]; dueDays: number; dueDate?: string;
  targeted: number; acknowledged: number; myAcknowledgedAt?: string; isOverdue: boolean;
}
export interface PolicyAckRow { employee: PerfPerson; acknowledgedAt?: string; signed: boolean; remindedAt?: string; }
export interface MyRelations { penalties: ErPenalty[]; letters: ErLetter[]; summons: ErCase[]; complaints: ErComplaint[]; policies: ErPolicy[]; appealDays: number; }
export interface ErSummary {
  openCases: number; reported: number; underInvestigation: number; oldCases: number; activePenalties: number; openAppeals: number; openComplaints: number;
  payrollPending: number; payrollPendingAmount: number; lettersToSign: number; policiesPendingAcks: number; byViolation: { name: string; count: number }[];
}

/** status chip tone */
export const erTone = (s?: string | null): string => {
  switch (s) {
    case 'Decided': case 'Resolved': case 'Upheld': case 'Published': case 'Sent': case 'Accepted':
      return 'ok';
    case 'UnderInvestigation': case 'InReview': case 'Active': case 'Submitted': case 'Modified': case 'Escalated':
      return 'info';
    case 'Reported': case 'UnderAppeal': case 'Pending': case 'Draft':
      return 'warn';
    case 'Cancelled': case 'Rejected': case 'Dismissed':
      return 'bad';
    default:
      return '';
  }
};
