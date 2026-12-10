// Models of the 360 evaluation module (mirror of ESSDtos.Evaluation360).
// Labels live in assets/i18n (evaluation.*). Statuses use statuses.<value>.
// The API serialises enums as strings (JsonStringEnumConverter) and uses camelCase.

export type EvalRaterType = 'Self' | 'Manager' | 'Peer' | 'Subordinate' | 'SecondLevelManager';
export type EvalPeerScope = 'SameDepartment' | 'SameTeam' | 'SameBusinessUnit' | 'WholeCompany';
export type EvalQuestionType = 'Rating' | 'Text';
export type EvalCycleStatus = 'Draft' | 'Active' | 'Closed' | 'Published' | 'Cancelled';
export type EvalParticipantStatus = 'Pending' | 'InProgress' | 'Completed';
export type EvalAssignmentStatus = 'Pending' | 'Draft' | 'Submitted';

export const RATER_TYPES: EvalRaterType[] = ['Self', 'Manager', 'SecondLevelManager', 'Peer', 'Subordinate'];
export const PEER_SCOPES: EvalPeerScope[] = ['SameDepartment', 'SameTeam', 'SameBusinessUnit', 'WholeCompany'];

// ------------------------------ setup ------------------------------
export interface EvalQuestion {
  id: number;
  competencyId: number;
  competencyName?: string;
  text: string;
  textAr?: string | null;
  questionType: EvalQuestionType;
  isRequired: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface EvalCompetency {
  id: number;
  name: string;
  nameAr?: string | null;
  description?: string | null;
  sortOrder: number;
  isActive: boolean;
  questions: EvalQuestion[];
}

export interface EvalRaterRule {
  id?: number;
  raterType: EvalRaterType;
  weight: number;
  minRaters: number;
  maxRaters: number;
  peerScope?: EvalPeerScope | null;
  raterJobNames: string[];
}

export interface EvalTemplateQuestionItem {
  questionId: number;
  sortOrder: number;
  text?: string;
  competencyName?: string;
}

export interface EvalTemplateListItem {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  jobNames: string[];
  questionsCount: number;
  totalWeight: number;
  raterTypes: EvalRaterType[];
}

export interface EvalTemplate {
  id: number;
  name: string;
  description?: string | null;
  isActive: boolean;
  isUsedInActiveCycle?: boolean;
  jobNames: string[];
  questions: EvalTemplateQuestionItem[];
  raterRules: EvalRaterRule[];
}

export interface EvalJobName {
  jobName: string;
  employeesCount: number;
  templateId?: number | null;
  templateName?: string | null;
}

export interface EvalEmployeeLookup {
  id: number;
  name: string;
  code?: string;
  jobName?: string;
  departmentCode?: string;
}

// ------------------------------ cycles ------------------------------
export interface EvalCycle {
  id: number;
  name: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  status: EvalCycleStatus;
  ratingScale: number;
  minRatersToShow: number;
  showResultsToEmployee: boolean;
  /** goal cycle whose goals score counts in the final score, and its weight (0..100) */
  goalCycleId?: number | null;
  goalCycleName?: string | null;
  goalsWeight?: number;
  launchedAt?: string | null;
  closedAt?: string | null;
  publishedAt?: string | null;
  participantsCount: number;
  assignmentsCount: number;
  submittedCount: number;
  completionPercent: number;
}

export interface SaveEvalCycle {
  id: number;
  name: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  ratingScale: number;
  minRatersToShow: number;
  showResultsToEmployee: boolean;
  /** goal cycle whose goals score counts in the final score, and its weight (0..100) */
  goalCycleId?: number | null;
  goalCycleName?: string | null;
  goalsWeight?: number;
}

export interface GenerateParticipantsRequest {
  cycleId: number;
  jobNames?: string[];
  departmentCodes?: string[];
  employeeIds?: number[];
  replaceExisting: boolean;
}

export interface GenerateParticipantsResult {
  participantsAdded: number;
  participantsReplaced: number;
  assignmentsAdded: number;
  employeesWithoutTemplate: string[];
  warnings: string[];
}

export interface EvalParticipant {
  id: number;
  cycleId: number;
  employeeId: number;
  employeeName: string;
  employeeCode?: string;
  jobName?: string;
  departmentCode?: string;
  templateId: number;
  templateName?: string;
  managerName?: string;
  status: EvalParticipantStatus;
  totalRaters: number;
  submittedRaters: number;
  finalScore?: number | null;
}

export interface EvalParticipantFilter {
  cycleId: number;
  search?: string;
  status?: EvalParticipantStatus | '';
  departmentCode?: string;
  pageIndex: number;
  pageSize: number;
}

export interface EvalAssignment {
  id: number;
  participantId: number;
  raterId: number;
  raterName: string;
  raterJobName?: string;
  raterType: EvalRaterType;
  status: EvalAssignmentStatus;
  submittedAt?: string | null;
  isManual: boolean;
}

export interface EvalCycleDashboard {
  cycle: EvalCycle;
  participantsCount: number;
  completedParticipants: number;
  inProgressParticipants: number;
  pendingParticipants: number;
  assignmentsTotal: number;
  assignmentsSubmitted: number;
  averageFinalScore?: number | null;
  byRaterType: { raterType: EvalRaterType; total: number; submitted: number }[];
  warnings: string[];
}

// ------------------------------ rater ------------------------------
export interface MyEvaluation {
  assignmentId: number;
  cycleId: number;
  cycleName: string;
  endDate: string;
  employeeId: number;
  employeeName: string;
  employeeJobName?: string;
  employeeImgUrl?: string;
  raterType: EvalRaterType;
  status: EvalAssignmentStatus;
  submittedAt?: string | null;
}

export interface EvalFormQuestion {
  questionId: number;
  text: string;
  textAr?: string | null;
  questionType: EvalQuestionType;
  isRequired: boolean;
  score?: number | null;
  comment?: string | null;
}

export interface EvalFormCompetency {
  competencyId: number;
  name: string;
  nameAr?: string | null;
  description?: string | null;
  questions: EvalFormQuestion[];
}

export interface EvalForm {
  assignmentId: number;
  cycleName: string;
  endDate: string;
  ratingScale: number;
  employeeName: string;
  employeeJobName?: string;
  raterType: EvalRaterType;
  status: EvalAssignmentStatus;
  isReadOnly: boolean;
  overallComment?: string | null;
  competencies: EvalFormCompetency[];
}

export interface SaveEvaluationRequest {
  assignmentId: number;
  overallComment?: string | null;
  submit: boolean;
  answers: { questionId: number; score?: number | null; comment?: string | null }[];
}

// ------------------------------ results ------------------------------
export interface EvalGroupScore {
  group: string;
  weight: number;
  invitedCount: number;
  responsesCount: number;
  average?: number | null;
  percent?: number | null;
  hidden: boolean;
}

export interface EvalCompetencyScore {
  competencyId: number;
  name: string;
  nameAr?: string | null;
  selfAverage?: number | null;
  othersAverage?: number | null;
  gap?: number | null;
  weightedPercent?: number | null;
  byGroup: Record<string, number | null>;
}

export interface EvalQuestionScore {
  questionId: number;
  competencyName: string;
  text: string;
  textAr?: string | null;
  othersAverage?: number | null;
  selfScore?: number | null;
  responsesCount: number;
}

export interface EvalParticipantReport {
  participantId: number;
  cycleId: number;
  cycleName: string;
  cycleStatus: EvalCycleStatus;
  employeeId: number;
  employeeName: string;
  employeeCode?: string;
  jobName?: string;
  templateName?: string;
  ratingScale: number;
  isEmployeeView: boolean;
  finalPercent?: number | null;
  finalOnScale?: number | null;
  invitedCount: number;
  responsesCount: number;
  groups: EvalGroupScore[];
  competencies: EvalCompetencyScore[];
  questions: EvalQuestionScore[];
  strengths: EvalQuestionScore[];
  developmentAreas: EvalQuestionScore[];
  comments: { group?: string | null; question?: string | null; text: string }[];
}

export interface MyEvalResult {
  participantId: number;
  cycleId: number;
  cycleName: string;
  publishedAt?: string | null;
  finalScore?: number | null;
}

export interface TeamEvalResult {
  participantId: number;
  cycleId: number;
  cycleName: string;
  cycleStatus: EvalCycleStatus;
  employeeId: number;
  employeeName: string;
  jobName?: string;
  status: EvalParticipantStatus;
  totalRaters: number;
  submittedRaters: number;
  finalScore?: number | null;
}

// ------------------------------ translation helpers ------------------------------
/** Translation key of a rater group / type ("Others" = merged anonymous group). */
export const raterKey = (group: string) => 'evaluation.raterTypes.' + group;
export const peerScopeKey = (scope: string) => 'evaluation.peerScopes.' + scope;
