import { BaseURL } from '../config/BaseURL';

/** AI recruitment assistant (LoqaHRAPI AiRecruitmentController). */
const base = `${BaseURL}/Ai`;
export const AiController = {
  status: `${base}/status`,
  test: `${base}/test`,
  usage: `${base}/usage`,
  screen: `${base}/screen`,
  screenOpening: `${base}/screenOpening`,
  openingScreenings: `${base}/openingScreenings`,
  applicationScreening: `${base}/applicationScreening`,
  jobDescription: `${base}/jobDescription`,
  applyJobDescription: `${base}/applyJobDescription`,
  interviewQuestions: `${base}/interviewQuestions`,
  managerSummary: `${base}/managerSummary`,
  outputs: `${base}/outputs`,
};
