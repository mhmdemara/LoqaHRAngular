import { BaseURL } from '../config/BaseURL';

const base = `${BaseURL}/Evaluation360`;

/** 360 evaluation endpoints (ESSWebApi Evaluation360Routes). Routes with {id} are built with the helper functions. */
export const Evaluation360Controller = {
  // ---------------- setup (admin, hr)
  getCompetencies: `${base}/setup/getCompetencies`,
  saveCompetency: `${base}/setup/saveCompetency`,
  deleteCompetency: (id: number) => `${base}/setup/deleteCompetency/${id}`,
  saveQuestion: `${base}/setup/saveQuestion`,
  deleteQuestion: (id: number) => `${base}/setup/deleteQuestion/${id}`,
  getTemplates: `${base}/setup/getTemplates`,
  getTemplate: (id: number) => `${base}/setup/getTemplate/${id}`,
  saveTemplate: `${base}/setup/saveTemplate`,
  deleteTemplate: (id: number) => `${base}/setup/deleteTemplate/${id}`,
  getJobNames: `${base}/setup/getJobNames`,
  getEmployees: `${base}/setup/getEmployees`,

  // ---------------- cycles (admin, hr)
  getCycles: `${base}/cycle/getCycles`,
  getCycle: (id: number) => `${base}/cycle/getCycle/${id}`,
  saveCycle: `${base}/cycle/saveCycle`,
  deleteCycle: (id: number) => `${base}/cycle/deleteCycle/${id}`,
  generateParticipants: `${base}/cycle/generateParticipants`,
  getParticipants: `${base}/cycle/getParticipants`,
  removeParticipant: (id: number) => `${base}/cycle/removeParticipant/${id}`,
  getAssignments: (participantId: number) => `${base}/cycle/getAssignments/${participantId}`,
  addAssignment: `${base}/cycle/addAssignment`,
  removeAssignment: (id: number) => `${base}/cycle/removeAssignment/${id}`,
  launch: (id: number) => `${base}/cycle/launch/${id}`,
  close: (id: number) => `${base}/cycle/close/${id}`,
  reopen: (id: number) => `${base}/cycle/reopen/${id}`,
  publish: (id: number) => `${base}/cycle/publish/${id}`,
  cancel: (id: number) => `${base}/cycle/cancel/${id}`,
  sendReminders: (id: number) => `${base}/cycle/sendReminders/${id}`,
  dashboard: (id: number) => `${base}/cycle/dashboard/${id}`,
  exportResults: (id: number) => `${base}/cycle/exportResults/${id}`,

  // ---------------- any employee
  getMyEvaluations: `${base}/getMyEvaluations`,
  getForm: (assignmentId: number) => `${base}/getForm/${assignmentId}`,
  saveEvaluation: `${base}/saveEvaluation`,
  getMyResults: `${base}/getMyResults`,
  getTeamResults: `${base}/getTeamResults`,
  getReport: (participantId: number) => `${base}/getReport/${participantId}`,
};
