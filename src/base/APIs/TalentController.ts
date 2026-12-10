import { BaseURL } from '../config/BaseURL';

/** Talent management (LoqaHRAPI TalentController). */
const base = `${BaseURL}/Talent`;
export const TalentController = {
  reviews: `${base}/reviews`,
  saveReview: `${base}/saveReview`,
  reviewStatus: `${base}/reviewStatus`,
  deleteReview: `${base}/deleteReview`,
  grid: `${base}/grid`,
  managerInput: `${base}/managerInput`,
  calibrate: `${base}/calibrate`,
  keyTalent: `${base}/keyTalent`,
  succession: `${base}/succession`,
  savePosition: `${base}/savePosition`,
  deletePosition: `${base}/deletePosition`,
  nominate: `${base}/nominate`,
  approveSuccessor: `${base}/approveSuccessor`,
  removeSuccessor: `${base}/removeSuccessor`,
  suggestions: `${base}/suggestions`,
  paths: `${base}/paths`,
  savePath: `${base}/savePath`,
  deletePath: `${base}/deletePath`,
  career: `${base}/career`,
  opportunities: `${base}/opportunities`,
  apply: `${base}/apply`,
  myApplications: `${base}/myApplications`,
  withdraw: `${base}/withdraw`,
};
