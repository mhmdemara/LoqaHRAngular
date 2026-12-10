import { BaseURL } from '../config/BaseURL';

/** Performance (LoqaHRAPI PerformanceController): competencies, goals, check-ins, PIP, IDP. Dates "yyyy-MM-dd". */
const base = `${BaseURL}/Performance`;
export const PerformanceController = {
  people: `${base}/people`,
  // competency framework
  competencies: `${base}/competencies`,
  saveCompetencyLevels: `${base}/saveCompetencyLevels`,
  jobProfiles: `${base}/jobProfiles`,
  saveJobProfile: `${base}/saveJobProfile`,
  employeeCompetencies: `${base}/employeeCompetencies`,
  assessCompetency: `${base}/assessCompetency`,
  // goal cycles, company / department goals
  goalCycles: `${base}/goalCycles`,
  saveGoalCycle: `${base}/saveGoalCycle`,
  goalCycleStatus: `${base}/goalCycleStatus`,
  deleteGoalCycle: `${base}/deleteGoalCycle`,
  orgGoals: `${base}/orgGoals`,
  saveGoal: `${base}/saveGoal`,
  deleteGoal: `${base}/deleteGoal`,
  // plans
  myPlan: `${base}/myPlan`,
  plan: `${base}/plan`,
  planOf: `${base}/planOf`,
  teamPlans: `${base}/teamPlans`,
  submitPlan: `${base}/submitPlan`,
  decidePlan: `${base}/decidePlan`,
  goalProgress: `${base}/goalProgress`,
  midReview: `${base}/midReview`,
  selfRate: `${base}/selfRate`,
  ratePlan: `${base}/ratePlan`,
  summary: `${base}/summary`,
  // check-ins
  checkIns: `${base}/checkIns`,
  saveCheckIn: `${base}/saveCheckIn`,
  deleteCheckIn: `${base}/deleteCheckIn`,
  acknowledgeCheckIn: `${base}/acknowledgeCheckIn`,
  // PIP
  pips: `${base}/pips`,
  myPips: `${base}/myPips`,
  pip: `${base}/pip`,
  savePip: `${base}/savePip`,
  startPip: `${base}/startPip`,
  acknowledgePip: `${base}/acknowledgePip`,
  pipReview: `${base}/pipReview`,
  closePip: `${base}/closePip`,
  deletePip: `${base}/deletePip`,
  pipCandidates: `${base}/pipCandidates`,
  // IDP
  myIdps: `${base}/myIdps`,
  teamIdps: `${base}/teamIdps`,
  idp: `${base}/idp`,
  saveIdp: `${base}/saveIdp`,
  submitIdp: `${base}/submitIdp`,
  decideIdp: `${base}/decideIdp`,
  idpItemProgress: `${base}/idpItemProgress`,
  cancelIdp: `${base}/cancelIdp`,
  deleteIdp: `${base}/deleteIdp`,
};
