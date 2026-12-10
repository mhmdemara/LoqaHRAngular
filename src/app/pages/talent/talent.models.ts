/** Talent management models (LoqaHRAPI LoqaHR.Dtos.Talent). Enums travel as their names. */
import { CompetencyGap, PerfPerson } from '../performance/performance.models';

export type TalentReviewStatus = 'Draft' | 'ManagerInput' | 'Calibration' | 'Closed';
export type TalentLevel = 'Low' | 'Medium' | 'High';
export type SuccessorReadiness = 'ReadyNow' | 'OneYear' | 'TwoPlusYears';
export type SuccessorStatus = 'Proposed' | 'Approved';
export type PositionCriticality = 'Important' | 'High' | 'Critical';
export type CareerMoveType = 'Promotion' | 'Lateral';

export const REVIEW_FLOW: TalentReviewStatus[] = ['Draft', 'ManagerInput', 'Calibration', 'Closed'];
export const LEVELS: TalentLevel[] = ['Low', 'Medium', 'High'];
export const READINESS: SuccessorReadiness[] = ['ReadyNow', 'OneYear', 'TwoPlusYears'];
export const CRITICALITY: PositionCriticality[] = ['Important', 'High', 'Critical'];
export const MOVES: CareerMoveType[] = ['Promotion', 'Lateral'];

export const levelNum = (l?: TalentLevel | null): number => (l ? LEVELS.indexOf(l) + 1 : 0);
/** 1..9 = (potential − 1) × 3 + performance */
export const boxOf = (perf?: TalentLevel | null, pot?: TalentLevel | null): number | null =>
  perf && pot ? (levelNum(pot) - 1) * 3 + levelNum(perf) : null;
/** grid rows top→bottom = potential High→Low, columns = performance Low→High */
export const GRID_ROWS = [
  [7, 8, 9],
  [4, 5, 6],
  [1, 2, 3],
];
/** tone of a box: 9/8/6 stars, 5/7/3 core, 1/2/4 attention */
export const boxTone = (b?: number | null): string => (!b ? '' : [6, 8, 9].includes(b) ? 'ok' : [3, 5, 7].includes(b) ? 'info' : b === 1 ? 'bad' : 'warn');

export interface TalentReview {
  id: number; name: string; description?: string; departmentCode?: string; goalCycleId?: number; goalCycleName?: string;
  evalCycleId?: number; evalCycleName?: string; lowThreshold: number; highThreshold: number; status: TalentReviewStatus;
  createdAt: string; closedAt?: string; employees: number; managerDone: number; calibrated: number; myTeam: number; myTeamDone: number;
}
export interface TalentEntry {
  id: number; employee: PerfPerson; managerName?: string; performanceScore?: number; suggestedPerformance?: TalentLevel;
  managerPerformance?: TalentLevel; managerPotential?: TalentLevel; managerNote?: string; managerSubmittedAt?: string;
  finalPerformance?: TalentLevel; finalPotential?: TalentLevel; calibrationNote?: string; riskOfLoss?: TalentLevel; impactOfLoss?: TalentLevel;
  isKeyTalent: boolean; box?: number; canManagerEdit: boolean; canCalibrate: boolean;
}
export interface TalentGrid { review: TalentReview; entries: TalentEntry[]; boxCounts: number[]; isHr: boolean; }
export interface KeyTalent {
  employee: PerfPerson; reviewId: number; reviewName: string; reviewDate?: string; box: number; performance?: TalentLevel; potential?: TalentLevel;
  riskOfLoss?: TalentLevel; impactOfLoss?: TalentLevel; isKeyTalent: boolean; successorFor: string[]; note?: string;
}

export interface Successor {
  id: number; employee: PerfPerson; readiness: SuccessorReadiness; status: SuccessorStatus; notes?: string; nominatedByName?: string;
  competencyFit?: number; box?: number; canRemove: boolean;
}
export interface CriticalPosition {
  id: number; jobPositionId: number; jobTitle: string; departmentName?: string; incumbentUserId?: number; incumbentName?: string;
  criticality: PositionCriticality; vacancyRisk: TalentLevel; notes?: string; isActive: boolean; successors: Successor[];
  readyNow: number; readySoon: number; isCovered: boolean;
}
export interface SuccessionSummary {
  positions: number; covered: number; coverage: number; withoutSuccessor: number; proposedToApprove: number; items: CriticalPosition[];
}
export interface SuccessorSuggestion { employee: PerfPerson; box?: number; competencyFit?: number; }

export interface CareerPath {
  id: number; fromJobPositionId: number; fromTitle: string; toJobPositionId: number; toTitle: string; moveType: CareerMoveType;
  typicalYears?: number; notes?: string;
}
export interface NextJob { path: CareerPath; gaps: CompetencyGap[]; fit?: number; openOpenings: number; }
export interface MyCareer {
  employee: PerfPerson; jobPositionId?: number; jobTitle?: string; nextJobs: NextJob[]; latestBox?: number; successorFor: string[];
}
export interface InternalOpening {
  id: number; referenceNumber: string; title: string; titleAr?: string; departmentCode: string; workLocation?: string; description?: string;
  requirements?: string; minExperienceYears?: number; closeDate?: string; matchesMyPath: boolean; myApplicationNumber?: string; myStatus?: string;
}
export interface MyInternalApplication { id: number; applicationNumber: string; jobTitle: string; referenceNumber: string; appliedAt: string; status: string; }
