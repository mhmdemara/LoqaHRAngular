/** Performance models (LoqaHRAPI LoqaHR.Dtos.Performance). Enums travel as their names. */

export type GoalCycleStatus = 'Draft' | 'Planning' | 'InProgress' | 'Review' | 'Closed';
export type GoalLevel = 'Company' | 'Department' | 'Individual';
export type GoalMeasureType = 'Percent' | 'Number' | 'Currency' | 'Milestone';
export type GoalStatus = 'Active' | 'Completed' | 'Cancelled';
export type GoalPlanStatus = 'Draft' | 'Submitted' | 'Approved' | 'Returned' | 'SelfRated' | 'Rated';
export type PipStatus = 'Draft' | 'Active' | 'Extended' | 'Succeeded' | 'Failed' | 'Cancelled';
export type PipSource = 'Manual' | 'Goals' | 'Evaluation';
export type PipObjectiveStatus = 'Open' | 'Met' | 'NotMet';
export type PipReviewRating = 'OnTrack' | 'AtRisk' | 'OffTrack';
export type IdpStatus = 'Draft' | 'Submitted' | 'Approved' | 'Returned' | 'Completed' | 'Cancelled';
export type IdpActivityType = 'Course' | 'Assignment' | 'Mentoring' | 'Reading' | 'Certification' | 'Other';
export type IdpItemStatus = 'NotStarted' | 'InProgress' | 'Done' | 'Cancelled';

export const CYCLE_FLOW: GoalCycleStatus[] = ['Draft', 'Planning', 'InProgress', 'Review', 'Closed'];
export const MEASURES: GoalMeasureType[] = ['Percent', 'Number', 'Currency', 'Milestone'];
export const ACTIVITY_TYPES: IdpActivityType[] = ['Course', 'Assignment', 'Mentoring', 'Reading', 'Certification', 'Other'];
export const PIP_DURATIONS = [30, 60, 90];

export interface PerfPerson { id: number; name: string; code?: string; jobName?: string; departmentCode?: string; }

export interface CompetencyLevel { level: number; name: string; description?: string; }
export interface Competency { id: number; name: string; nameAr?: string; description?: string; isActive: boolean; levels: CompetencyLevel[]; jobsCount: number; }
export interface JobCompetency { competencyId: number; competencyName?: string; requiredLevel: number; }
export interface JobProfile { jobPositionId: number; title: string; code?: string; departmentName?: string; competencies: JobCompetency[]; }
export interface CompetencyGap {
  competencyId: number; competencyName: string; requiredLevel?: number; currentLevel?: number; gap: number; note?: string; assessedAt?: string;
}
export interface EmployeeCompetencies { employee: PerfPerson; jobPositionId?: number; jobTitle?: string; competencies: CompetencyGap[]; canAssess: boolean; }

export interface GoalCycle {
  id: number; name: string; description?: string; startDate: string; endDate: string; planningDeadline?: string; midReviewDate?: string;
  status: GoalCycleStatus; minGoals: number; maxGoals: number; ratingScale: number; plansCount: number; approvedCount: number; ratedCount: number;
}
export interface GoalUpdate { id: number; value?: number; progress: number; note?: string; byName?: string; createdAt: string; }
export interface Goal {
  id: number; cycleId: number; level: GoalLevel; planId?: number; departmentCode?: string; parentGoalId?: number; parentGoalTitle?: string;
  title: string; description?: string; measureType: GoalMeasureType; startValue?: number; targetValue?: number; currentValue?: number; unit?: string;
  weight: number; dueDate?: string; progress: number; status: GoalStatus; selfRating?: number; selfComment?: string;
  managerRating?: number; managerComment?: string; alignedCount: number; updates: GoalUpdate[];
}
export interface GoalPlan {
  id: number; cycleId: number; cycleName?: string; cycleStatus: GoalCycleStatus; ratingScale: number; minGoals: number; maxGoals: number;
  employee: PerfPerson; managerName?: string; status: GoalPlanStatus; submittedAt?: string; approvedAt?: string; returnNote?: string;
  midReviewAt?: string; midReviewNote?: string; selfRatedAt?: string; ratedAt?: string; managerSummary?: string; finalScore?: number;
  totalWeight: number; overallProgress: number; goalsCount: number; goals: Goal[];
  isMine: boolean; canEditGoals: boolean; canSubmit: boolean; canApprove: boolean; canUpdateProgress: boolean; canMidReview: boolean;
  canSelfRate: boolean; canRate: boolean;
}
export interface PerformanceSummary {
  cycleId?: number; cycleName?: string; cycleStatus?: GoalCycleStatus; employees: number; plansDraft: number; plansSubmitted: number;
  plansApproved: number; plansRated: number; averageProgress?: number; averageScore?: number; activePips: number;
  idpsPendingApproval: number; activeIdps: number; checkInsLast30Days: number; plans: GoalPlan[];
}

export interface CheckIn {
  id: number; employee: PerfPerson; managerName?: string; meetingDate: string; goalId?: number; goalTitle?: string; summary: string;
  actionItems?: string; employeeComment?: string; acknowledgedAt?: string; isMine: boolean; canEdit: boolean;
}

export interface PipObjective { id: number; title: string; successCriteria?: string; dueDate?: string | null; status: PipObjectiveStatus; comment?: string; }
export interface PipReview { id: number; reviewDate: string; rating: PipReviewRating; notes: string; byName?: string; }
export interface Pip {
  id: number; employee: PerfPerson; managerId: number; managerName?: string; source: PipSource; sourceId?: number; reason: string; support?: string;
  startDate: string; durationDays: number; endDate: string; daysLeft: number; status: PipStatus; acknowledgedAt?: string; employeeComment?: string;
  outcomeNote?: string; closedAt?: string; objectivesMet: number; objectivesCount: number; lastRating?: PipReviewRating;
  objectives: PipObjective[]; reviews: PipReview[]; isMine: boolean; canManage: boolean;
}
export interface PipCandidate { employee: PerfPerson; source: PipSource; sourceId: number; sourceName: string; score: number; }

export interface IdpItem {
  id: number; competencyId?: number | null; competencyName?: string; currentLevel?: number | null; targetLevel?: number | null;
  activityType: IdpActivityType; courseId?: number | null; courseTitle?: string; title: string; description?: string; mentorId?: number | null; mentorName?: string; dueDate?: string | null;
  status: IdpItemStatus; progress: number; note?: string; completedAt?: string;
}
export interface Idp {
  id: number; employee: PerfPerson; managerName?: string; title: string; startDate: string; endDate: string; careerAspiration?: string;
  targetJobPositionId?: number | null; targetJobTitle?: string; status: IdpStatus; submittedAt?: string; approvedAt?: string; returnNote?: string;
  completedAt?: string; progress: number; itemsDone: number; itemsCount: number; items: IdpItem[];
  isMine: boolean; canEdit: boolean; canSubmit: boolean; canApprove: boolean; canUpdateItems: boolean;
}

/** "2026-12-08T00:00:00" -> "2026-12-08" */
export const ymd = (iso?: string | null): string => (iso || '').substring(0, 10);
export const todayYmd = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const addDaysYmd = (v: string, n: number): string => {
  const [y, m, d] = v.split('-').map(Number);
  const x = new Date(y, m - 1, d + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const listOf = <T>(res: any): T[] => (res?.isSuccess && Array.isArray(res.data) ? res.data : []);
/** a 400 with a validation list in data -> shown as details by AlertService */
export const withDetails = (res: any) => {
  if (res && !res.isSuccess && Array.isArray(res.data)) res.error = res.data;
  return res;
};
/** CSS tone of a status chip. */
export const tone = (s?: string | null): string => {
  switch (s) {
    case 'Approved': case 'Rated': case 'Completed': case 'Succeeded': case 'Met': case 'Done': case 'OnTrack': case 'InProgress': case 'Valid':
      return 'ok';
    case 'Submitted': case 'SelfRated': case 'Planning': case 'Review': case 'Active': case 'Extended': case 'Enrolled': case 'Open':
      return 'info';
    case 'Returned': case 'AtRisk': case 'Draft': case 'PendingApproval': case 'Pending': case 'ExpiringSoon': case 'Planned':
      return 'warn';
    case 'Failed': case 'Cancelled': case 'NotMet': case 'OffTrack': case 'Rejected': case 'NoShow': case 'Overdue': case 'Expired':
      return 'bad';
    default:
      return '';
  }
};
