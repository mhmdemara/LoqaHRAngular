import { BaseURL } from '../config/BaseURL';

const base = `${BaseURL}/Recruitment`;
const careers = `${BaseURL}/Careers`;

/** Recruitment endpoints (ESSWebApi RecruitmentRoutes). Routes with {id} are built with the helper functions. */
export const RecruitmentController = {
  lookups: `${base}/lookups`,
  users: `${base}/users`,
  access: `${base}/access`,

  // manpower plans (admin, hr)
  getPlans: `${base}/plans/getPlans`,
  getPlan: (id: number) => `${base}/plans/getPlan/${id}`,
  savePlan: `${base}/plans/savePlan`,
  activatePlan: (id: number) => `${base}/plans/activate/${id}`,
  closePlan: (id: number) => `${base}/plans/close/${id}`,
  deletePlan: (id: number) => `${base}/plans/delete/${id}`,

  // requisitions
  getRequisitions: `${base}/requisitions/getRequisitions`,
  getRequisition: (id: number) => `${base}/requisitions/getRequisition/${id}`,
  checkBudget: `${base}/requisitions/checkBudget`,
  saveRequisition: `${base}/requisitions/save`,
  submitRequisition: (id: number) => `${base}/requisitions/submit/${id}`,
  cancelRequisition: (id: number) => `${base}/requisitions/cancel/${id}`,
  closeRequisition: (id: number) => `${base}/requisitions/close/${id}`,
  deleteRequisition: (id: number) => `${base}/requisitions/delete/${id}`,

  // job openings
  getOpenings: `${base}/openings/getOpenings`,
  getOpening: (id: number) => `${base}/openings/getOpening/${id}`,
  openingFromRequisition: (requisitionId: number) => `${base}/openings/fromRequisition/${requisitionId}`,
  saveOpening: `${base}/openings/save`,
  openingAction: (action: 'approve' | 'publish' | 'hold' | 'resume' | 'extend' | 'close' | 'cancel', id: number) => `${base}/openings/${action}/${id}`,
  saveChannel: (id: number) => `${base}/openings/${id}/channels/save`,
  removeChannel: (id: number, channelId: number) => `${base}/openings/${id}/channels/remove/${channelId}`,

  // candidates
  getCandidates: `${base}/candidates/getCandidates`,
  getCandidate: (id: number) => `${base}/candidates/getCandidate/${id}`,
  saveCandidate: `${base}/candidates/save`,
  addApplication: `${base}/candidates/addApplication`,

  // applications
  getApplications: `${base}/applications/getApplications`,
  getApplication: (id: number) => `${base}/applications/getApplication/${id}`,
  stageCounts: (jobOpeningId: number) => `${base}/applications/stageCounts/${jobOpeningId}`,
  changeStage: `${base}/applications/changeStage`,
  addNote: (id: number) => `${base}/applications/${id}/notes/add`,

  // ---------------- batch 2
  screeningTemplates: `${base}/setup/screeningTemplates`,
  saveScreeningTemplate: `${base}/setup/screeningTemplates/save`,
  deleteScreeningTemplate: (id: number) => `${base}/setup/screeningTemplates/delete/${id}`,
  offerTemplates: `${base}/setup/offerTemplates`,
  saveOfferTemplate: `${base}/setup/offerTemplates/save`,
  deleteOfferTemplate: (id: number) => `${base}/setup/offerTemplates/delete/${id}`,
  offerPlaceholders: `${base}/setup/offerPlaceholders`,

  getScreening: (applicationId: number) => `${base}/screening/${applicationId}`,
  saveScreening: `${base}/screening/save`,

  applicationInterviews: (applicationId: number) => `${base}/interviews/application/${applicationId}`,
  myInterviews: `${base}/interviews/mine`,
  getInterview: (id: number) => `${base}/interviews/${id}`,
  scheduleInterview: `${base}/interviews/schedule`,
  interviewStatus: (id: number) => `${base}/interviews/${id}/status`,
  remindEvaluators: (id: number) => `${base}/interviews/${id}/remind`,
  getEvaluation: (id: number) => `${base}/interviews/${id}/evaluation`,
  saveEvaluation: `${base}/interviews/evaluation/save`,

  applicationAssessments: (applicationId: number) => `${base}/assessments/application/${applicationId}`,
  saveAssessment: `${base}/assessments/save`,
  deleteAssessment: (id: number) => `${base}/assessments/delete/${id}`,

  selectionBoard: (jobOpeningId: number) => `${base}/selection/board/${jobOpeningId}`,
  getRecommendation: (id: number) => `${base}/selection/${id}`,
  saveRecommendation: `${base}/selection/save`,
  submitRecommendation: (id: number) => `${base}/selection/submit/${id}`,
  cancelRecommendation: (id: number) => `${base}/selection/cancel/${id}`,

  getOffers: `${base}/offers/getOffers`,
  getOffer: (id: number) => `${base}/offers/${id}`,
  createOffer: `${base}/offers/create`,
  saveOffer: `${base}/offers/save`,
  offerAction: (action: 'submit' | 'send' | 'revise' | 'withdraw', id: number) => `${base}/offers/${id}/${action}`,
  offerLetter: (id: number) => `${base}/offers/${id}/letter`,

  // ---------------- batch 3
  preEmploymentTemplates: `${base}/setup/preEmploymentTemplates`,
  savePreEmploymentTemplate: `${base}/setup/preEmploymentTemplates/save`,
  deletePreEmploymentTemplate: (id: number) => `${base}/setup/preEmploymentTemplates/delete/${id}`,
  preEmployment: (applicationId: number) => `${base}/preEmployment/${applicationId}`,
  startPreEmployment: (applicationId: number) => `${base}/preEmployment/${applicationId}/start`,
  addPreEmploymentItem: `${base}/preEmployment/items/add`,
  deletePreEmploymentItem: (id: number) => `${base}/preEmployment/items/${id}/delete`,
  reviewPreEmploymentItem: (id: number) => `${base}/preEmployment/items/${id}/review`,

  getHires: `${base}/hiring/getHires`,
  hiringForApplication: (applicationId: number) => `${base}/hiring/application/${applicationId}`,
  saveHiring: `${base}/hiring/save`,
  hiringAction: (action: 'submit' | 'retry' | 'cancel' | 'complete', id: number) => `${base}/hiring/${id}/${action}`,

  onboardingTemplates: `${base}/setup/onboardingTemplates`,
  saveOnboardingTemplate: `${base}/setup/onboardingTemplates/save`,
  deleteOnboardingTemplate: (id: number) => `${base}/setup/onboardingTemplates/delete/${id}`,
  onboardingAssignees: `${base}/setup/onboardingAssignees`,
  saveOnboardingAssignees: `${base}/setup/onboardingAssignees/save`,
  onboardingPlans: `${base}/onboarding/getPlans`,
  onboardingPlan: (id: number) => `${base}/onboarding/${id}`,
  myOnboardingTasks: `${base}/onboarding/myTasks`,
  updateOnboardingTask: (id: number) => `${base}/onboarding/tasks/${id}/update`,
  reassignOnboardingTask: (id: number, assigneeId: number) => `${base}/onboarding/tasks/${id}/reassign/${assigneeId}`,
  addOnboardingTask: `${base}/onboarding/tasks/add`,
  onboardingAction: (action: 'confirmJoining' | 'managerConfirm' | 'cancel', id: number) => `${base}/onboarding/${id}/${action}`,

  talentSearch: `${base}/talent/search`,
  talentTags: `${base}/talent/tags`,
  talentProfile: (candidateId: number) => `${base}/talent/${candidateId}`,
  talentSetTags: (candidateId: number) => `${base}/talent/${candidateId}/tags`,
  talentAddContact: (candidateId: number) => `${base}/talent/${candidateId}/contacts/add`,
  talentAnonymize: (candidateId: number) => `${base}/talent/${candidateId}/anonymize`,

  messageTemplates: `${base}/setup/messageTemplates`,
  saveMessageTemplate: `${base}/setup/messageTemplates/save`,
  resetMessageTemplate: (key: string) => `${base}/setup/messageTemplates/${encodeURIComponent(key)}/reset`,
  previewMessageTemplate: `${base}/setup/messageTemplates/preview`,

  dashboard: `${base}/reports/dashboard`,
  reportRows: (kind: string) => `${base}/reports/rows/${kind}`,

  // files
  uploadFile: `${base}/files/upload`,
  downloadFile: (id: number) => `${base}/files/download/${id}`,
  deleteFile: (id: number) => `${base}/files/delete/${id}`,
};

/** Public careers portal (no employee token: see CareersService). */
export const CareersController = {
  company: (c: string) => `${careers}/${encodeURIComponent(c)}`,
  filters: (c: string) => `${careers}/${encodeURIComponent(c)}/filters`,
  jobs: (c: string) => `${careers}/${encodeURIComponent(c)}/jobs`,
  job: (c: string, ref: string) => `${careers}/${encodeURIComponent(c)}/jobs/${encodeURIComponent(ref)}`,
  requestCode: (c: string) => `${careers}/${encodeURIComponent(c)}/auth/requestCode`,
  verifyCode: (c: string) => `${careers}/${encodeURIComponent(c)}/auth/verifyCode`,
  profile: `${careers}/me/profile`,
  uploadFile: `${careers}/me/files/upload`,
  downloadFile: (id: number) => `${careers}/me/files/download/${id}`,
  deleteFile: (id: number) => `${careers}/me/files/delete/${id}`,
  apply: `${careers}/me/apply`,
  applications: `${careers}/me/applications`,
  withdraw: (id: number) => `${careers}/me/applications/${id}/withdraw`,
  offer: (id: number) => `${careers}/me/offers/${id}`,
  respondOffer: (id: number) => `${careers}/me/offers/${id}/respond`,
  preEmployment: `${careers}/me/preEmployment`,
  preEmploymentUpload: (itemId: number) => `${careers}/me/preEmployment/${itemId}/upload`,
  onboarding: `${careers}/me/onboarding`,
  onboardingConfirm: (id: number) => `${careers}/me/onboarding/${id}/confirm`,
};

/** Calendar links come as "Careers/interviews/.." when the API does not know its public address. */
export function apiLink(url?: string | null): string | null {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : `${BaseURL}/${url.replace(/^\/+/, '')}`;
}
