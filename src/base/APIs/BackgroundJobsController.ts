import { BaseURL } from '../config/BaseURL';

/** Background jobs monitor (platform admin only). */
export const BackgroundJobsController = {
  getAll: `${BaseURL}/BackgroundJobs/getAll`,
  getById: `${BaseURL}/BackgroundJobs/getById`,
  stats: `${BaseURL}/BackgroundJobs/stats`,
  create: `${BaseURL}/BackgroundJobs/create`,
  retry: `${BaseURL}/BackgroundJobs/retry`,
  retryDeadLetters: `${BaseURL}/BackgroundJobs/retryDeadLetters`,
  cancel: `${BaseURL}/BackgroundJobs/cancel`,
  delete: `${BaseURL}/BackgroundJobs/delete`,
  recurring: `${BaseURL}/BackgroundJobs/recurring`,
  createRecurring: `${BaseURL}/BackgroundJobs/recurring/create`,
  updateRecurring: `${BaseURL}/BackgroundJobs/recurring/update`,
  deleteRecurring: `${BaseURL}/BackgroundJobs/recurring/delete`,
  triggerRecurring: `${BaseURL}/BackgroundJobs/recurring/trigger`,
};
