import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { NavSection } from './nav-item/nav-item';

const ALL = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.User];
const HR = [RolesEnum.Admin, RolesEnum.HR];
const RECRUITMENT_TEAM = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.Recruiter];

/**
 * Side menu, grouped by what the user is doing:
 *   me (my requests / self service) -> approvals -> my team (managers only) -> HR work -> administration.
 * Labels: "nav.sections.<id>" and "nav.items.<label>" in assets/i18n.
 * Icons: Tabler icons (angular-tabler-icons is already registered in app.config).
 */
export const navSections: NavSection[] = [
  {
    id: 'home',
    noCaption: true,
    items: [
      { label: 'dashboard', icon: 'layout-dashboard', route: '/dashboard', roles: ALL },
      { label: 'companyDashboard', icon: 'chart-histogram', route: '/dashboard/company', roles: HR },
      { label: 'platformDashboard', icon: 'building-skyscraper', route: '/dashboard/platform', roles: [RolesEnum.SuperAdmin] },
    ],
  },
  {
    id: 'myRequests',
    roles: ALL,
    expandedByDefault: true,
    items: [
      { label: 'myLeaves', icon: 'beach', route: '/requests/leave' },
      { label: 'myPermissions', icon: 'clock-hour-4', route: '/requests/permission' },
      { label: 'myAttendanceCorrections', icon: 'fingerprint', route: '/requests/attendanceCorrection' },
      { label: 'myOvertime', icon: 'clock-plus', route: '/requests/overtime' },
      { label: 'myBusinessTrips', icon: 'plane', route: '/requests/travel' },
      { label: 'myExitReentry', icon: 'plane-departure', route: '/requests/exitReentry' },
      { label: 'myLetters', icon: 'mail-opened', route: '/requests/letter' },
      { label: 'myTraining', icon: 'school', route: '/training/requests-list' },
      { label: 'myResignation', icon: 'door-exit', route: '/requests/resignation' },
      { label: 'myClearance', icon: 'clipboard-check', route: '/requests/clearance' },
    ],
  },
  {
    id: 'selfService',
    roles: ALL,
    expandedByDefault: true,
    items: [
      { label: 'myAttendance', icon: 'calendar-time', route: '/attendance/attendance-list' },
      { label: 'myTimesheet', icon: 'calendar-stats', route: '/timesheet/my' },
      { label: 'myEvaluations', icon: 'star', route: '/evaluation/my-evaluations', badge: 'myEvaluations' },
      { label: 'myResults', icon: 'chart-bar', route: '/evaluation/my-results' },
      { label: 'myInterviews', icon: 'calendar-user', route: '/recruitment/my-interviews' },
      { label: 'myOnboardingTasks', icon: 'list-check', route: '/recruitment/my-onboarding-tasks' },
      { label: 'myDelegations', icon: 'arrows-exchange', route: '/workflow/delegations' },
    ],
  },
  {
    id: 'approvals',
    roles: ALL,
    expandedByDefault: true,
    items: [
      { label: 'pendingApprovals', icon: 'checklist', route: '/request-management/pending-requests-list', badge: 'pendingApprovals' },
      { label: 'approvalHistory', icon: 'history', route: '/request-management/approval-history' },
      { label: 'allPendingRequests', icon: 'list-search', route: '/request-management/all-pending-requests', roles: HR },
      { label: 'inactiveApproval', icon: 'list-search', route: '/request-management/inactive-approval', roles: HR },
    ],
  },
  {
    id: 'myTeam',
    requiresTeam: true,
    expandedByDefault: true,
    items: [
      { label: 'teamMembers', icon: 'users-group', route: '/team/team-list' },
      { label: 'teamLeaves', icon: 'beach', route: '/team/team-leave-request' },
      { label: 'teamAttendance', icon: 'user-check', route: '/team/team-attendance' },
      { label: 'teamAttendanceReport', icon: 'report-analytics', route: '/team/team-attendance-report' },
      { label: 'teamTimesheets', icon: 'calendar-check', route: '/timesheet/team' },
      { label: 'teamRoster', icon: 'layout-grid', route: '/shifts/roster' },
      { label: 'teamShifts', icon: 'calendar-event', route: '/team/team-shifts' },
      { label: 'teamLeaderShifts', icon: 'calendar-user', route: '/team/team-manager-shifts' },
      { label: 'teamEvaluations', icon: 'award', route: '/evaluation/team' },
      { label: 'teamRequisitions', icon: 'user-plus', route: '/recruitment/requisitions' },
      { label: 'teamCandidates', icon: 'users-plus', route: '/recruitment/applications' },
      { label: 'teamOnboarding', icon: 'user-check', route: '/recruitment/onboarding' },
    ],
  },
  {
    id: 'recruitment',
    roles: RECRUITMENT_TEAM,
    items: [
      { label: 'recruitmentDashboard', icon: 'chart-pie', route: '/recruitment/dashboard' },
      { label: 'requisitions', icon: 'file-plus', route: '/recruitment/requisitions' },
      { label: 'jobOpenings', icon: 'speakerphone', route: '/recruitment/openings' },
      { label: 'applications', icon: 'layout-kanban', route: '/recruitment/applications' },
      { label: 'candidates', icon: 'user-search', route: '/recruitment/candidates' },
      { label: 'jobOffers', icon: 'file-certificate', route: '/recruitment/offers' },
      { label: 'hires', icon: 'id-badge-2', route: '/recruitment/hiring' },
      { label: 'onboardingPlans', icon: 'user-check', route: '/recruitment/onboarding' },
      { label: 'talentPool', icon: 'users-group', route: '/recruitment/talent' },
      { label: 'manpowerPlans', icon: 'chart-dots-3', route: '/recruitment/plans', roles: HR },
      { label: 'screeningTemplates', icon: 'list-check', route: '/recruitment/setup/screening', roles: HR },
      { label: 'offerTemplates', icon: 'template', route: '/recruitment/setup/offer-templates', roles: HR },
      { label: 'preEmploymentChecklists', icon: 'checklist', route: '/recruitment/setup/pre-employment', roles: HR },
      { label: 'onboardingSetup', icon: 'settings-check', route: '/recruitment/setup/onboarding', roles: HR },
      { label: 'messageTemplates', icon: 'mail-cog', route: '/recruitment/setup/messages', roles: HR },
    ],
  },
  {
    id: 'employeeRequests',
    roles: HR,
    items: [
      { label: 'requestForEmployee', icon: 'user-plus', route: '/requests/hr' },
      { label: 'allLeaves', icon: 'beach', route: '/hr/all-leaves' },
      { label: 'allExcuses', icon: 'clock-hour-4', route: '/hr/all-excuse' },
      { label: 'allBusinessTrips', icon: 'plane', route: '/hr/all-business-trip' },
      { label: 'allTraining', icon: 'school', route: '/hr/all-training' },
      { label: 'allVisaExit', icon: 'plane-departure', route: '/hr/all-reentry-visa' },
      { label: 'allLetters', icon: 'mail-opened', route: '/hr/all-letters' },
      { label: 'allExpenses', icon: 'receipt-2', route: '/hr/all-expenses' },
      { label: 'allBankInstallation', icon: 'building-bank', route: '/hr/all-bank-installation' },
      { label: 'allTransfers', icon: 'transfer', route: '/hr/all-transfer-workers' },
      { label: 'allResignations', icon: 'door-exit', route: '/hr/all-resignation' },
      { label: 'allClearance', icon: 'clipboard-check', route: '/hr/all-clearance' },
    ],
  },
  {
    id: 'attendanceHr',
    roles: HR,
    items: [
      { label: 'attendanceDaily', icon: 'calendar-stats', route: '/attendance/attendance-report' },
      { label: 'attendanceAll', icon: 'list-details', route: '/attendance/all-users-attendance-list' },
      { label: 'attendanceTracker', icon: 'fingerprint', route: '/attendance/all-users-attendance-tracker' },
      { label: 'timesheetsHr', icon: 'calendar-check', route: '/timesheet/team' },
      { label: 'shiftRoster', icon: 'layout-grid', route: '/shifts/roster' },
      { label: 'allAttendanceCorrections', icon: 'fingerprint', route: '/requests/hr/attendanceCorrection' },
      { label: 'allOvertime', icon: 'clock-plus', route: '/requests/hr/overtime' },
      { label: 'leaveBalance', icon: 'scale', route: '/reports/leave-balance' },
    ],
  },
  {
    id: 'evaluationSetup',
    roles: HR,
    items: [
      { label: 'evaluationCycles', icon: 'refresh-dot', route: '/evaluation/admin/cycles' },
      { label: 'evaluationTemplates', icon: 'template', route: '/evaluation/admin/templates' },
      { label: 'evaluationCompetencies', icon: 'target-arrow', route: '/evaluation/admin/competencies' },
    ],
  },
  {
    id: 'organization',
    roles: HR,
    items: [
      { label: 'orgChart', icon: 'hierarchy-2', route: '/organization/chart' },
      { label: 'departments', icon: 'building-community', route: '/organization/department' },
      { label: 'businessUnits', icon: 'briefcase', route: '/organization/businessUnit' },
      { label: 'jobPositions', icon: 'id-badge-2', route: '/organization/position' },
      { label: 'holidays', icon: 'calendar-event', route: '/organization/holiday' },
    ],
  },
  {
    id: 'administration',
    roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.ITSupport, RolesEnum.SuperAdmin],
    items: [
      { label: 'users', icon: 'users', route: '/users/list', roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.ITSupport] },
      { label: 'timeKeepers', icon: 'user-cog', route: '/users/users-time-keeper-list', roles: HR },
      { label: 'workflows', icon: 'git-branch', route: '/workflow-management/list', roles: HR },
      { label: 'workflowAnalytics', icon: 'chart-histogram', route: '/system/workflow-analytics', roles: HR },
      { label: 'allDelegations', icon: 'arrows-exchange', route: '/workflow/admin/delegations', roles: HR },
      { label: 'auditLog', icon: 'history', route: '/system/audit-log', roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin] },
      { label: 'backgroundJobs', icon: 'list-check', route: '/system/background-jobs', roles: [RolesEnum.SuperAdmin] },
    ],
  },
  {
    id: 'settings',
    roles: HR,
    items: [
      { label: 'basicSettings', icon: 'settings', route: '/settings/basic-settings' },
      { label: 'shifts', icon: 'clock-play', route: '/work-shifts/work-shifts-list' },
      { label: 'shiftRotations', icon: 'repeat', route: '/shifts/setup' },
      { label: 'shiftAssignments', icon: 'users-group', route: '/shifts/assignments' },
      { label: 'permissionTypes', icon: 'tags', route: '/permissions/permission-type-list' },
      { label: 'leaveTypes', icon: 'beach', route: '/request-types/leave' },
      { label: 'travelTypes', icon: 'plane', route: '/request-types/travel' },
      { label: 'trainingTypes', icon: 'school', route: '/request-types/training' },
      { label: 'resignationTypes', icon: 'door-exit', route: '/request-types/resignation' },
      { label: 'loanTypes', icon: 'cash', route: '/request-types/loan' },
      { label: 'expenseTypes', icon: 'receipt', route: '/request-types/expense' },
      { label: 'branches', icon: 'building', route: '/branches/branches-list' },
      { label: 'dashboardSettings', icon: 'layout-board', route: '/settings/dashboard-settings' },
      { label: 'mobileAppSettings', icon: 'device-mobile', route: '/settings/mobile-app-settings' },
      { label: 'smsSettings', icon: 'message-2', route: '/settings/sms-settings' },
      { label: 'paypalSettings', icon: 'credit-card', route: '/settings/paypal-settings' },
      { label: 'blog', icon: 'article', route: '/settings/blog', roles: [RolesEnum.Admin] },
    ],
  },
];
