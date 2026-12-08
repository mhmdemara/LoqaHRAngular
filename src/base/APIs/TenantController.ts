import { BaseURL } from '../config/BaseURL';

export const TenantController = {
  get: `${BaseURL}/Tenant/get`,
  plans: `${BaseURL}/public/tenant/plans`,
  checkCode: `${BaseURL}/public/tenant/checkCode`,
  register: `${BaseURL}/public/tenant/register`,
};
