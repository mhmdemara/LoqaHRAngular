import { BaseURL } from '../config/BaseURL';

export const DashboardController = {
  getHomeAPI: `${BaseURL}/Dashboard/GetHomeAPI`,
  /** ?directOnly= : the manager's team today + leaves of the next 7 days (hasTeam=false when he has no team) */
  myTeamToday: `${BaseURL}/Dashboard/myTeamToday`,
  getMainDashboard: `${BaseURL}/Review/MainDashboard`,
  getDashboardData: `${BaseURL}/getDashboardData`,
};