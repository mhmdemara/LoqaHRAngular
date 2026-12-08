import { BaseURL } from '../config/BaseURL';

export const WorkflowTypeController = {
  getDDL: `${BaseURL}/WorkflowType/getDDL`,
  getAll: `${BaseURL}/WorkflowType/getAll`,
  getById: `${BaseURL}/WorkflowType/getById`,
  create: `${BaseURL}/WorkflowType/create`,
  delete: `${BaseURL}/WorkflowType/delete`,
  // step conditions
  getTargetEntities: `${BaseURL}/WorkflowType/getTargetEntities`,
  getConditionFields: `${BaseURL}/WorkflowType/getConditionFields`,
  validateCondition: `${BaseURL}/WorkflowType/validateCondition`,
};
