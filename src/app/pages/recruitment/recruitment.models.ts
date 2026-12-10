// Recruitment models (camelCase copies of ESSDtos/Recruitment). Enums travel as strings (JsonStringEnumConverter).

export const RequisitionTypes = ['NewPosition', 'Replacement', 'HeadcountIncrease', 'TemporaryReplacement'] as const;
export const EmploymentTypes = ['FullTime', 'PartTime', 'Temporary', 'Contract', 'Internship'] as const;
export const RequisitionStatuses = ['Draft', 'PendingApproval', 'Approved', 'Rejected', 'Cancelled', 'Filled', 'Closed'] as const;
export const OpeningStatuses = ['Draft', 'Approved', 'Published', 'OnHold', 'Closed', 'Cancelled'] as const;
export const PostingChannels = ['CareersPortal', 'CompanyWebsite', 'LinkedIn', 'JobBoard', 'Referral', 'Internal', 'Agency', 'Other'] as const;
export const CandidateSources = ['CareersPortal', 'LinkedIn', 'JobBoard', 'Referral', 'Agency', 'WalkIn', 'Internal', 'Manual', 'Other'] as const;
export const SkillKinds = ['Skill', 'Language', 'Certification', 'License'] as const;
export const NeedReasons = ['Expansion', 'Replacement', 'NewPosition', 'Temporary'] as const;
/** Pipeline order shown on the board (offer / hired are set by later steps). */
export const Stages = [
  'New', 'CvScreening', 'UnderReview', 'Shortlisted', 'HrInterview', 'TechnicalInterview', 'Assessment', 'FinalInterview',
  'Selected', 'OfferPreparation', 'OfferSent', 'OfferAccepted', 'Hired', 'OnHold', 'Rejected', 'Withdrawn',
] as const;
export const ReasonStages = ['Rejected', 'Withdrawn', 'OnHold'];

export interface Lookup { value: string; name: string; }
export interface UserLookup { id: number; name: string; jobName?: string; departmentCode?: string; }
export interface RecLookups { branches: Lookup[]; departments: Lookup[]; jobTitles: string[]; recruiters: UserLookup[]; }
export interface RecAccess { isHrAdmin: boolean; isRecruiter: boolean; isTeam: boolean; canCreateRequisition: boolean; }
export interface RecAudit { action: string; fromStatus?: string; toStatus?: string; reason?: string; byName?: string; byCandidate: boolean; at: string; }
export interface RecFile { id: number; category: string; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string; }
export interface WorkflowStepView { stepOrder: number; status: string; assignedTo?: string; actionBy?: string; onBehalfOf?: string; comment?: string; actionDate?: string; }

export interface PlanLine {
  id: number; branchId?: number | null; branchName?: string; departmentCode: string; section?: string; jobTitle: string; grade?: string;
  approvedHeadcount: number; plannedHires: number; budget: number; costCenter?: string; needReason: string; notes?: string;
  currentHeadcount?: number; committedVacancies?: number; gap?: number; available?: number; committedCost?: number; availableBudget?: number;
}
export interface PlanListItem { id: number; planNumber: string; fiscalYear: number; title: string; status: string; linesCount: number; approvedHeadcount: number; budget: number; }
export interface Plan extends PlanListItem { justification?: string; activatedAt?: string; lines: PlanLine[]; files: RecFile[]; }

export interface BudgetCheck {
  status: string; planLineId?: number; planNumber?: string; approvedHeadcount: number; currentHeadcount: number; committedVacancies: number;
  available: number; budget: number; committedCost: number; availableBudget: number; requestedCost: number; needsException: boolean;
}
export interface RequisitionListItem {
  id: number; requisitionNumber: string; status: string; requestType: string; jobTitle: string; departmentCode: string; departmentName?: string;
  branchName?: string; vacancies: number; filledCount: number; vacanciesWithoutOpening: number; budgetStatus: string; isBudgetException: boolean;
  hiringManagerName?: string; createdByName?: string; createdAt: string; submittedAt?: string; expectedJoiningDate?: string;
}
export interface Requisition {
  id: number; requestType: string; employmentType: string; branchId?: number | null; departmentCode: string; section?: string; jobTitle: string; grade?: string;
  hiringManagerId?: number | null; reportingToId?: number | null; vacancies: number; replacedEmployeeId?: number | null; replacementReason?: string;
  expectedJoiningDate?: string | null; workLocation?: string; workingSchedule?: string; jobDescription?: string; responsibilities?: string;
  qualifications?: string; minExperienceYears?: number | null; experience?: string; skills?: string; certifications?: string; languages?: string;
  salaryFrom?: number | null; salaryTo?: number | null; allowances?: number | null; costCenter?: string; exceptionJustification?: string;
  // details only
  requisitionNumber?: string; status?: string; branchName?: string; departmentName?: string; hiringManagerName?: string; reportingToName?: string;
  replacedEmployeeName?: string; estimatedCost?: number; budgetStatus?: string; isBudgetException?: boolean; budgetCheck?: BudgetCheck;
  filledCount?: number; vacanciesWithoutOpening?: number; createdByName?: string; createdAt?: string; submittedAt?: string; approvedAt?: string;
  lastDecisionReason?: string; canEdit?: boolean; canSubmit?: boolean; canCancel?: boolean; canClose?: boolean; canCreateOpening?: boolean;
  workflowSteps?: WorkflowStepView[]; history?: RecAudit[]; files?: RecFile[]; openings?: OpeningListItem[];
}

export interface OpeningListItem {
  id: number; referenceNumber: string; title: string; titleAr?: string; status: string; requisitionNumber?: string; departmentCode: string;
  departmentName?: string; branchName?: string; employmentType: string; vacancies: number; hiredCount: number; applicationsCount: number;
  newApplicationsCount: number; recruiterName?: string; hiringManagerName?: string; publishDate?: string; closeDate?: string; isPublic: boolean;
}
export interface Channel { id: number; channel: string; url?: string; campaignCode?: string; postedAt?: string; endedAt?: string; }
export interface Opening {
  id: number; requisitionId?: number | null; isWithoutRequisition: boolean; exceptionReason?: string; title: string; titleAr?: string;
  branchId?: number | null; departmentCode: string; jobTitle: string; employmentType: string; workLocation?: string; vacancies: number;
  recruiterId?: number | null; hiringManagerId?: number | null; description?: string; descriptionAr?: string; requirements?: string;
  minExperienceYears?: number | null; showSalary: boolean; salaryFrom?: number | null; salaryTo?: number | null; isPublic: boolean;
  publishDate?: string | null; closeDate?: string | null; screeningTemplateId?: number | null;
  referenceNumber?: string; status?: string; requisitionNumber?: string; branchName?: string; departmentName?: string; recruiterName?: string;
  hiringManagerName?: string; publishedAt?: string; hiredCount?: number; portalPath?: string; canEdit?: boolean; canManage?: boolean;
  channels?: Channel[]; applicationsByStage?: Record<string, number>; history?: RecAudit[];
}

export interface Education { degree: string; university?: string; major?: string; graduationYear?: number | null; gpa?: string; }
export interface Experience { company: string; position: string; fromDate?: string | null; toDate?: string | null; responsibilities?: string; reasonForLeaving?: string; }
export interface Skill { kind: string; name: string; level?: string; issuer?: string; expiresOn?: string | null; }
export interface CandidateProfile {
  id: number; fullName: string; email: string; mobile?: string; dateOfBirth?: string | null; nationality?: string; city?: string; country?: string;
  currentJobTitle?: string; currentEmployer?: string; totalExperienceYears?: number | null; expectedSalary?: number | null;
  noticePeriodDays?: number | null; availabilityDate?: string | null; linkedInUrl?: string; source: string;
  educations: Education[]; experiences: Experience[]; skills: Skill[];
}
export interface CandidateListItem {
  id: number; candidateNumber: string; fullName: string; email: string; mobile?: string; currentJobTitle?: string;
  totalExperienceYears?: number; city?: string; source: string; applicationsCount: number; createdAt: string;
}
export interface Candidate extends CandidateProfile {
  candidateNumber: string; consentAt?: string; createdAt: string; hasCv: boolean; files: RecFile[];
  applications: ApplicationListItem[]; possibleDuplicates: CandidateListItem[];
}

export interface ApplicationListItem {
  id: number; applicationNumber: string; candidateId: number; candidateName: string; candidateEmail?: string; candidateMobile?: string;
  currentJobTitle?: string; totalExperienceYears?: number; jobOpeningId: number; jobReference: string; jobTitle: string; stage: string;
  source: string; appliedAt: string; stageChangedAt: string; expectedSalary?: number;
}
export interface ApplicationNote { id: number; text: string; visibility: string; byName?: string; at: string; }
export interface Application extends ApplicationListItem {
  coverLetter?: string; campaignCode?: string; referredByName?: string; lastStageReason?: string; previousStage?: string;
  candidate?: Candidate; allowedStages: string[]; notes: ApplicationNote[]; history: RecAudit[]; canManage: boolean;
  screeningScore?: number; recommendationId?: number; recommendationStatus?: string; offerId?: number; offerStatus?: string; isPanelOnly?: boolean;
}
export interface BulkResult { succeeded: number; errors: string[]; }

// careers portal
export interface PortalCompany { id: number; code: string; name: string; logoUrl?: string; }
export interface PortalJob {
  referenceNumber: string; title: string; titleAr?: string; departmentName?: string; branchName?: string; workLocation?: string;
  employmentType: string; minExperienceYears?: number; salaryFrom?: number; salaryTo?: number; publishDate?: string; closeDate?: string;
  description?: string; descriptionAr?: string; requirements?: string; alreadyApplied: boolean;
}
export interface PortalApplication {
  id: number; applicationNumber: string; jobReference: string; jobTitle: string; jobTitleAr?: string; appliedAt: string;
  publicStatus: string; statusDate: string; canWithdraw: boolean;
  interviews: PortalInterview[]; offerId?: number; offerStatus?: string;
}
export interface CandidateSession { token: string; expiresAt: string; candidateId: number; email: string; fullName?: string; profileCompleted: boolean; tenantId: number; }

/** yyyy-MM-dd for the API (dates without time zone shifts). */
export function apiDate(d: any): string | null {
  if (!d) return null;
  const x = d instanceof Date ? d : new Date(d);
  if (isNaN(x.getTime())) return null;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}

export function fileSize(b: number): string {
  return b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`;
}

// =====================================================================================
//  Batch 2: screening, interviews, assessments, selection, offers
// =====================================================================================

export const CriterionTypes = ['Qualification', 'Experience', 'TechnicalSkills', 'Communication', 'Certification', 'Language', 'Other'] as const;
export const ScreeningRecommendations = ['Shortlist', 'Hold', 'Reject'] as const;
export const InterviewTypes = ['Phone', 'Hr', 'Technical', 'Panel', 'Final'] as const;
export const InterviewModes = ['InPerson', 'Online', 'Phone'] as const;
export const PanelRoles = ['Lead', 'Member', 'Observer'] as const;
export const InterviewRecommendations = ['StronglyRecommended', 'Recommended', 'Hold', 'NotRecommended'] as const;
export const EvaluationCriteria = ['technicalKnowledge', 'communication', 'problemSolving', 'relevantExperience', 'jobFit'] as const;
export const AssessmentTypes = ['Technical', 'Language', 'Personality', 'Practical', 'Other'] as const;
export const AssessmentStatuses = ['Pending', 'Completed', 'Cancelled'] as const;
export const AssessmentResults = ['None', 'Passed', 'Failed'] as const;
export const OfferStatuses = ['Draft', 'PendingApproval', 'Approved', 'Sent', 'Viewed', 'Accepted', 'Rejected', 'Negotiation', 'Expired', 'Withdrawn'] as const;

export interface ScreeningCriterion { id: number; name: string; nameAr?: string; type: string; weight: number; sortOrder: number; hint?: string; }
export interface ScreeningTemplate { id: number; name: string; nameAr?: string; description?: string; isDefault: boolean; isActive: boolean; totalWeight: number; usedBy: number; criteria: ScreeningCriterion[]; }
export interface ScreeningLine {
  criterionId?: number; name: string; nameAr?: string; type: string; weight: number; hint?: string; score?: number | null; comment?: string;
  suggestedScore?: number; suggestionReason?: string; suggestionReasonAr?: string;
}
export interface ScreeningForm {
  applicationId: number; templateId?: number; templateName?: string; saved: boolean; totalScore: number; recommendation?: string; notes?: string;
  scoredByName?: string; scoredAt?: string; canEdit: boolean; lines: ScreeningLine[];
}

export interface PanelMember { userId: number; name?: string; jobName?: string; role: string; evaluationRequired: boolean; }
export interface InterviewListItem {
  id: number; applicationId: number; applicationNumber?: string; candidateName?: string; jobOpeningId: number; jobTitle?: string; round: number;
  type: string; mode: string; status: string; scheduledAt: string; durationMinutes: number; location?: string; meetingUrl?: string;
  panelCount: number; submittedEvaluations: number; requiredEvaluations: number; averageScore?: number; myEvaluationStatus?: string; myRole?: string;
}
export interface Evaluation {
  id: number; interviewId: number; evaluatorId: number; evaluatorName?: string; status: string; technicalKnowledge?: number; communication?: number;
  problemSolving?: number; relevantExperience?: number; jobFit?: number; averageScore?: number; recommendation?: string; strengths?: string;
  concerns?: string; comments?: string; submittedAt?: string; editedByAdmin: boolean;
}
export interface Interview extends InterviewListItem {
  candidateNotes?: string; statusReason?: string; rescheduleCount: number; panel: PanelMember[]; evaluations: Evaluation[];
  canManage: boolean; canEvaluate: boolean; icsUrl?: string;
}
export interface EvaluationForm { interview: Interview; evaluation: Evaluation; candidate?: CandidateProfile; candidateFiles: RecFile[]; readOnly: boolean; }

export interface Assessment {
  id: number; applicationId: number; type: string; name: string; provider?: string; scheduledAt?: string | null; status: string;
  score?: number | null; maxScore?: number | null; result: string; notes?: string; files: RecFile[];
}

export interface CandidateComparison {
  applicationId: number; candidateId: number; candidateName: string; currentJobTitle?: string; stage: string; screeningScore?: number;
  screeningRecommendation?: string; interviewsDone: number; interviewAverage?: number; recommendations: Record<string, number>;
  assessmentsPassed: number; assessmentsFailed: number; totalExperienceYears?: number; expectedSalary?: number; noticePeriodDays?: number;
  availabilityDate?: string; recommendationStatus?: string;
}
export interface HiringRecommendation {
  id: number; recommendationNumber: string; jobOpeningId: number; jobTitle?: string; applicationId: number; candidateName?: string; status: string;
  justification: string; hrRecommendation?: string; hiringManagerRecommendation?: string; proposedSalary?: number; proposedJoiningDate?: string;
  isAboveRange: boolean; createdAt: string; createdByName?: string; submittedAt?: string; approvedAt?: string;
  backups: { applicationId: number; candidateName?: string; rank: number }[]; workflowSteps: WorkflowStepView[]; offerId?: number;
  canSubmit: boolean; canCancel: boolean; canCreateOffer: boolean;
}
export interface SelectionBoard {
  jobOpeningId: number; referenceNumber: string; title: string; vacancies: number; hiredCount: number; openSlots: number;
  salaryFrom?: number; salaryTo?: number; canManage: boolean; candidates: CandidateComparison[]; recommendations: HiringRecommendation[];
}

export interface OfferTemplate { id: number; name: string; bodyEn: string; bodyAr: string; isDefault: boolean; isActive: boolean; }
export interface OfferTerms {
  branchId?: number | null; departmentCode: string; jobTitle: string; grade?: string; reportingManagerId?: number | null; employmentType: string;
  workLocation?: string; joiningDate?: string | null; basicSalary: number; housingAllowance: number; transportationAllowance: number;
  otherAllowances: number; benefits?: string; probationMonths?: number | null; contractDurationMonths?: number | null; workingHours?: string;
  expiryDate?: string | null; changeReason?: string;
  /** salary by salary code (sent on save) */
  salaryLines?: { salaryCodeId: number; amount: number }[];
}
/** Saved salary line (code, name, basic flag, amount). */
export interface RecSalaryLine { salaryCodeId: number; code: string; name: string; isBasic: boolean; amount: number; }
export interface OfferVersion extends OfferTerms {
  id: number; versionNo: number; status: string; grossSalary: number; isAboveRange: boolean; branchName?: string; reportingManagerName?: string;
  candidateRequestedSalary?: number; negotiationNote?: string; createdAt: string; createdByName?: string; submittedAt?: string; approvedAt?: string;
  workflowSteps: WorkflowStepView[];
  /** salary lines, basic first */
  lines?: RecSalaryLine[];
}
export interface OfferListItem {
  id: number; offerNumber: string; applicationId: number; candidateName?: string; jobTitle?: string; jobReference?: string; status: string;
  currentVersionNo: number; grossSalary: number; joiningDate?: string; expiryDate?: string; sentAt?: string; respondedAt?: string; createdAt: string;
}
export interface Offer extends OfferListItem {
  candidateId: number; jobOpeningId: number; recommendationId: number; templateId?: number; candidateEmail?: string; viewedAt?: string;
  acceptedName?: string; acceptedIp?: string; responseReason?: string; current: OfferVersion; versions: OfferVersion[]; history: RecAudit[];
  files: RecFile[]; canEdit: boolean; canSubmit: boolean; canSend: boolean; canRevise: boolean; canWithdraw: boolean;
}

export interface PortalInterview {
  id: number; jobTitle: string; type: string; mode: string; status: string; scheduledAt: string; durationMinutes: number;
  location?: string; meetingUrl?: string; notes?: string; icsUrl?: string;
}
export interface PortalOffer {
  id: number; offerNumber: string; jobTitle: string; jobTitleAr?: string; status: string; versionNo: number; sentAt?: string; expiryDate?: string;
  joiningDate?: string; basicSalary: number; housingAllowance: number; transportationAllowance: number; otherAllowances: number; grossSalary: number;
  letterHtmlEn?: string; letterHtmlAr?: string; canRespond: boolean; candidateName?: string; respondedAt?: string;
  salaryLines?: RecSalaryLine[];
}

/** Local date (picker) + "HH:mm" -> ISO UTC string for the API. */
export function toUtcIso(date: Date | null | undefined, time: string): string | null {
  if (!date) return null;
  const [h, m] = (time || '09:00').split(':').map((x) => +x);
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h || 0, m || 0, 0);
  return d.toISOString();
}

/** Prints an HTML letter in a clean window (the browser offers "Save as PDF"). */
export function printLetter(html: string, title: string, rtl: boolean): void {
  const w = window.open('', '_blank', 'width=900,height=1000');
  if (!w) return;
  const dir = rtl ? 'rtl' : 'ltr';
  w.document.write(`<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><title>${title.replace(/[<>&]/g, '')}</title>
<style>body{font-family:Tahoma,Arial,sans-serif;max-width:760px;margin:32px auto;color:#222;line-height:1.6;font-size:14px}
table{border-collapse:collapse;width:100%;margin:12px 0}td{border:1px solid #ddd;padding:6px 10px}h1,h2,h3{color:#333}
@media print{body{margin:0}}</style></head><body>${html}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}

/** "Add to Google Calendar" link (no account data leaves the browser until the user clicks). */
export function googleCalendarUrl(title: string, startIso: string, minutes: number, where: string): string {
  const s = new Date(startIso);
  const e = new Date(s.getTime() + minutes * 60000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${f(s)}/${f(e)}&location=${encodeURIComponent(where)}`;
}

/** Same colors as app-status-badge for badges whose text is not a status. */
export function toneCls(t?: string | null): string {
  switch (t) {
    case 'success': return 'bg-light-success text-success';
    case 'warning': return 'bg-light-warning text-warning';
    case 'error': return 'bg-light-error text-error';
    case 'primary': return 'bg-light-primary text-primary';
    default: return 'bg-light text-muted';
  }
}

// =====================================================================================
//  Batch 3: pre-employment, hiring + ERP, onboarding, talent pool, messages, reports
// =====================================================================================

export const PreEmploymentTypes = ['Document', 'ReferenceCheck', 'BackgroundCheck', 'LicenseCheck', 'MedicalCheck', 'Other'] as const;
export const PreEmploymentStatuses = ['Pending', 'UnderReview', 'Verified', 'Rejected', 'Expired', 'Waived'] as const;
export const CandidateDocCategories = ['IdDocument', 'Passport', 'Certificate', 'ExperienceLetter', 'BankDetails', 'MedicalReport', 'Photo', 'Other'] as const;
export const HiringStatuses = ['Draft', 'Ready', 'Sent', 'Completed', 'Failed', 'Cancelled'] as const;
export const OnboardingParties = ['Hr', 'It', 'Administration', 'Finance', 'Security', 'HiringManager', 'Employee'] as const;
export const AssignableParties = ['Hr', 'It', 'Administration', 'Finance', 'Security'] as const;
export const OnboardingTaskStatuses = ['NotStarted', 'InProgress', 'Completed', 'OnHold', 'Rejected'] as const;
export const TaskPriorities = ['Low', 'Normal', 'High'] as const;
export const ContactChannels = ['Email', 'Phone', 'WhatsApp', 'Meeting', 'Other'] as const;
export const ReportKinds = ['openings', 'applications', 'interviews', 'offers', 'hires', 'onboarding'] as const;

export interface PreEmploymentTemplateItem {
  id: number; name: string; nameAr?: string; type: string; category?: string | null; isMandatory: boolean; candidateUploads: boolean;
  requiresExpiry: boolean; instructions?: string; sortOrder: number;
}
export interface PreEmploymentTemplate {
  id: number; name: string; nameAr?: string; isDefault: boolean; isActive: boolean; employmentType?: string | null; departmentCode?: string | null; items: PreEmploymentTemplateItem[];
}
export interface PreEmploymentItem extends PreEmploymentTemplateItem {
  applicationId: number; status: string; expiryDate?: string; submittedAt?: string; reviewedByName?: string; reviewedAt?: string;
  rejectReason?: string; notes?: string; files: RecFile[];
}
export interface PreEmployment {
  applicationId: number; started: boolean; total: number; done: number; mandatoryTotal: number; mandatoryDone: number; complete: boolean;
  canManage: boolean; items: PreEmploymentItem[]; history: RecAudit[];
}
export interface PortalPreEmployment { applicationId: number; jobTitle: string; jobTitleAr?: string; total: number; done: number; complete: boolean; items: PreEmploymentItem[]; }

export interface HiringLog { direction: string; success: boolean; httpStatus?: number; message?: string; durationMs: number; at: string; }
export interface Hiring {
  id: number; hireNumber?: string; applicationId: number; candidateId: number; offerId: number; offerNumber?: string; jobOpeningId: number; jobReference?: string;
  status: string; fullName: string; nationalId?: string; nationality?: string; mobile?: string; email?: string; dateOfBirth?: string; branchId?: number;
  branchName?: string; departmentCode: string; section?: string; jobTitle: string; grade?: string; managerId?: number; managerName?: string; costCenter?: string;
  joiningDate?: string; actualJoiningDate?: string; employmentType: string; basicSalary: number; housingAllowance: number; transportationAllowance: number;
  otherAllowances: number; grossSalary: number; salaryLines?: RecSalaryLine[]; contractReference?: string; employeeNumber?: string; attempts: number; lastAttemptAt?: string;
  nextAttemptAt?: string; lastError?: string; sentAt?: string; completedAt?: string; cancelReason?: string; integrationMode: string;
  preEmploymentComplete: boolean; missing: string[]; warnings: string[]; canEdit: boolean; canSubmit: boolean; canRetry: boolean; canCancel: boolean;
  canCompleteManually: boolean; onboardingPlanId?: number; logs: HiringLog[]; history: RecAudit[];
}
export interface HiringListItem {
  id: number; hireNumber: string; applicationId: number; fullName: string; jobTitle: string; departmentCode: string; status: string; joiningDate: string;
  employeeNumber?: string; attempts: number; lastError?: string; nextAttemptAt?: string; completedAt?: string; createdAt: string;
}

export interface OnboardingTaskTemplate {
  id: number; name: string; nameAr?: string; description?: string; party: string; category?: string; priority: string; dueDaysFromJoining: number; isMandatory: boolean;
  branchId?: number | null; departmentCode?: string | null; jobTitle?: string | null; isActive: boolean; sortOrder: number;
}
export interface PartyAssignee { id: number; party: string; userId: number; userName?: string; branchId?: number | null; branchName?: string; }
export interface OnboardingTask {
  id: number; planId: number; name: string; nameAr?: string; description?: string; party: string; category?: string; assigneeId?: number; assigneeName?: string; dueDate: string;
  priority: string; isMandatory: boolean; status: string; comment?: string; completedAt?: string; completedByName?: string; isOverdue: boolean; canUpdate: boolean;
  employeeName?: string; jobTitle?: string; joiningDate?: string; files: RecFile[];
}
export interface OnboardingPlanListItem {
  id: number; applicationId: number; employeeName: string; employeeNumber?: string; jobTitle: string; departmentCode: string; joiningDate: string;
  actualJoiningDate?: string; status: string; tasksTotal: number; tasksDone: number; overdue: number; progress: number; managerName?: string;
}
export interface OnboardingPlan extends OnboardingPlanListItem {
  hiringRecordId: number; branchId?: number; branchName?: string; managerId?: number; employeeConfirmedAt?: string; managerConfirmedAt?: string;
  managerConfirmedByName?: string; hrConfirmedAt?: string; hrConfirmedByName?: string; completedAt?: string; missing: string[]; canManage: boolean;
  canManagerConfirm: boolean; tasks: OnboardingTask[]; history: RecAudit[];
}
export interface PortalOnboarding {
  planId: number; jobTitle: string; joiningDate: string; actualJoiningDate?: string; status: string; employeeConfirmedAt?: string; canConfirm: boolean; myTasks: OnboardingTask[];
}

export interface TalentListItem {
  id: number; candidateNumber: string; fullName: string; currentJobTitle?: string; totalExperienceYears?: number; city?: string; source: string; tags: string[];
  skills: string[]; applicationsCount: number; hasActiveApplication: boolean; lastJobTitle?: string; lastStage?: string; lastActivityAt?: string;
  bestScreeningScore?: number; bestInterviewAverage?: number;
}
export interface ContactLog { id: number; channel: string; note: string; contactedAt: string; jobOpeningId?: number; jobTitle?: string; byName?: string; }
export interface TalentHistory { applicationId: number; jobReference: string; jobTitle: string; stage: string; appliedAt: string; screeningScore?: number; interviewAverage?: number; lastReason?: string; }
export interface TalentProfile {
  candidateId: number; tags: string[]; contacts: ContactLog[]; history: TalentHistory[]; canAnonymize: boolean; lastActivityAt?: string; retentionDue: boolean;
}
export interface TagCount { tag: string; count: number; }

export interface MessageTemplate {
  eventKey: string; subjectEn: string; subjectAr: string; bodyEn: string; bodyAr: string; isActive: boolean; isCustom: boolean; placeholders: string[]; audience: string;
}

export interface KeyCount { key: string; count: number; }
export interface GroupStats { key: string; openings: number; vacancies: number; applications: number; hires: number; }
export interface SourceStats { source: string; applications: number; shortlisted: number; offers: number; hires: number; shortlistRate: number; hireRate: number; }
export interface SlaStats { stage: string; targetDays: number; averageDays: number; transitions: number; withinTargetRate: number; breachingNow: number; }
export interface RecruitmentDashboard {
  openOpenings: number; openVacancies: number; pendingRequisitions: number; activeApplications: number; newApplications: number; upcomingInterviews: number;
  offersPending: number; hires: number; offerAcceptanceRate?: number; avgTimeToFillDays?: number; avgTimeToHireDays?: number; onboardingProgress?: number;
  onboardingOverdueTasks: number; integrationFailures: number; applicantsByStage: KeyCount[]; offersByStatus: KeyCount[]; hiresByMonth: KeyCount[];
  byDepartment: GroupStats[]; byBranch: GroupStats[]; sources: SourceStats[]; sla: SlaStats[]; nextInterviews: InterviewListItem[];
}
export interface ReportRows { kind: string; columns: string[]; rows: Record<string, any>[]; }

/** Kind of onboarding task (orientation / provisioning can be followed apart). */
export const OnboardingCategories = ['General', 'Orientation', 'Provisioning'];
