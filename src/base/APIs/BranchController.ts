import { BaseURL } from '../config/BaseURL';

export const BranchController = {
  getAllBranches: `${BaseURL}/Branch/getAllBranches`,
  getAllBranchesDDL: `${BaseURL}/Branch/getAllBranchesDDL`,
  getUserBranches: `${BaseURL}/Branch/GetUserBranches`,
  getBranchUsers: `${BaseURL}/Branch/GetBranchUsers`,
  create: `${BaseURL}/Branch/create`,
  update: `${BaseURL}/Branch/update`,
  delete: `${BaseURL}/Branch/delete`,
  updateUserBranch: `${BaseURL}/Branch/UpdateUserBranch`,
  updateBranchUsers: `${BaseURL}/Branch/UpdateBranchUsers`,
};
