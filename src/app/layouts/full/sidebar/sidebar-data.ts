import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { NavSection } from './nav-item/nav-item';

const ALL = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.User];
const HR = [RolesEnum.Admin, RolesEnum.HR];
const RECRUITMENT_TEAM = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.Recruiter];
const ADMINS = [RolesEnum.Admin, RolesEnum.SuperAdmin];

/**
 * Every page of the portal, grouped in sections, and the sections in workspaces (me / team / hr / admin):
 * the side menu lists one workspace at a time.
 *   - items with the same `group` are one menu line and are shown as tabs above the page
 *   - items with a `hub` are cards of a hub page (/hub/:id), not menu lines
 *   - `hidden` items are reached from another page (e.g. the tabs of "My requests")
 * All of them keep their title / breadcrumb (page header) and are found by the search and by Ctrl+K.
 * Labels: "nav.sections.<id>", "nav.items.<label>", "nav.groups.<group>", "nav.hubGroups.<hubGroup>".
 * Icons: Tabler icons (angular-tabler-icons is already registered in app.config).
 */
export const navSections: NavSection[] = [
  // ======================================================================= me
  {
    id: 'home',
    workspace: 'me',
    noCaption: true,
    items: [{ label: 'dashboard', icon: 'layout-dashboard', route: '/dashboard', roles: ALL }],
  },
  {
    id: 'myRequests',
    workspace: 'me',
    roles: ALL,
    expandedByDefault: true,
    items: [
      { label: 'myRequestsAll', icon: 'clipboard-list', route: '/requests', keywords: 'requests طلبات' },
      { label: 'myLeaves', icon: 'beach', route: '/requests/leave', hidden: true, keywords: 'vacation إجازة' },
      { label: 'myPermissions', icon: 'clock-hour-4', route: '/requests/permission', hidden: true, keywords: 'excuse استئذان' },
      { label: 'myAttendanceCorrections', icon: 'fingerprint', route: '/requests/attendanceCorrection', hidden: true },
      { label: 'myOvertime', icon: 'clock-plus', route: '/requests/overtime', hidden: true },
      { label: 'myBusinessTrips', icon: 'plane', route: '/requests/travel', hidden: true },
      { label: 'myExitReentry', icon: 'plane-departure', route: '/requests/exitReentry', hidden: true },
      { label: 'myLetters', icon: 'mail-opened', route: '/requests/letter', hidden: true },
      { label: 'myResignation', icon: 'door-exit', route: '/requests/resignation', hidden: true },
      { label: 'myClearance', icon: 'clipboard-check', route: '/requests/clearance', hidden: true },
      { label: 'myTraining', icon: 'school', route: '/training/requests-list' },
    ],
  },
  {
    id: 'selfService',
    workspace: 'me',
    roles: ALL,
    expandedByDefault: true,
    items: [
      { label: 'myAttendance', icon: 'calendar-time', route: '/attendance/attendance-list' },
      { label: 'myTimesheet', icon: 'calendar-stats', route: '/timesheet/my' },
      { label: 'myRecords', icon: 'folder-open', route: '/employee-records/mine' },
      { label: 'myExit', icon: 'arrows-exchange', route: '/employee-records/exit' },
      { label: 'myEvaluations', icon: 'star', route: '/evaluation/my-evaluations', badge: 'myEvaluations', group: 'myEvaluation' },
      { label: 'myResults', icon: 'chart-bar', route: '/evaluation/my-results', group: 'myEvaluation' },
      { label: 'myGoals', icon: 'target', route: '/performance/my-goals', group: 'myPerformance', keywords: 'goals okr kpi أهداف' },
      { label: 'myIdp', icon: 'stairs-up', route: '/performance/my-idp', group: 'myPerformance', keywords: 'idp development تطوير' },
      { label: 'myCheckIns', icon: 'messages', route: '/performance/my-check-ins', group: 'myPerformance' },
      { label: 'myCompetencies', icon: 'brain', route: '/performance/my-competencies', group: 'myPerformance' },
      { label: 'myPip', icon: 'lifebuoy', route: '/performance/my-pip', group: 'myPerformance', keywords: 'pip improvement تحسين' },
      { label: 'myLearning', icon: 'school', route: '/learning/my-learning', group: 'myLearning', keywords: 'training courses تدريب دورات' },
      { label: 'courseCatalog', icon: 'books', route: '/learning/catalog', group: 'myLearning', keywords: 'training courses catalog تدريب دورات' },
      { label: 'myInterviews', icon: 'calendar-user', route: '/recruitment/my-interviews' },
      { label: 'myOnboardingTasks', icon: 'list-check', route: '/recruitment/my-onboarding-tasks' },
      { label: 'myDelegations', icon: 'arrows-exchange', route: '/workflow/delegations' },
    ],
  },
  {
    id: 'approvals',
    workspace: 'me',
    roles: ALL,
    expandedByDefault: true,
    items: [
      { label: 'pendingApprovals', icon: 'checklist', route: '/request-management/pending-requests-list', badge: 'pendingApprovals', group: 'approvals' },
      { label: 'approvalHistory', icon: 'history', route: '/request-management/approval-history', group: 'approvals' },
    ],
  },

  // ======================================================================= team (managers)
  {
    id: 'myTeam',
    workspace: 'team',
    requiresTeam: true,
    expandedByDefault: true,
    items: [
      { label: 'teamMembers', icon: 'users-group', route: '/team/team-list' },
      { label: 'teamLeaves', icon: 'beach', route: '/team/team-leave-request' },
      { label: 'teamAttendance', icon: 'user-check', route: '/team/team-attendance', group: 'teamAttendance' },
      { label: 'teamAttendanceReport', icon: 'report-analytics', route: '/team/team-attendance-report', group: 'teamAttendance' },
      { label: 'teamTimesheets', icon: 'calendar-check', route: '/timesheet/team', group: 'teamAttendance' },
      { label: 'teamRoster', icon: 'layout-grid', route: '/shifts/roster', group: 'teamShifts' },
      { label: 'teamShifts', icon: 'calendar-event', route: '/team/team-shifts', group: 'teamShifts' },
      { label: 'teamLeaderShifts', icon: 'calendar-user', route: '/team/team-manager-shifts', group: 'teamShifts' },
      { label: 'teamEvaluations', icon: 'award', route: '/evaluation/team' },
    ],
  },
  {
    id: 'teamPerformance',
    workspace: 'team',
    requiresTeam: true,
    expandedByDefault: true,
    items: [
      { label: 'teamGoals', icon: 'target', route: '/performance/team-goals', group: 'teamPerformance', keywords: 'goals okr kpi أهداف' },
      { label: 'teamCheckIns', icon: 'messages', route: '/performance/team-check-ins', group: 'teamPerformance' },
      { label: 'teamIdps', icon: 'stairs-up', route: '/performance/idps', group: 'teamPerformance' },
      { label: 'teamPips', icon: 'lifebuoy', route: '/performance/pips', group: 'teamPerformance' },
      { label: 'teamCompetencies', icon: 'brain', route: '/performance/employee-competencies', group: 'teamPerformance' },
      { label: 'teamLearning', icon: 'school', route: '/learning/team', keywords: 'training تدريب' },
      { label: 'employeeGoals', icon: 'target', route: '/performance/plan', hidden: true },
    ],
  },
  {
    id: 'teamPeople',
    workspace: 'team',
    requiresTeam: true,
    expandedByDefault: true,
    items: [
      { label: 'teamProbation', icon: 'hourglass', route: '/employee-records/probation', group: 'teamPeople' },
      { label: 'teamActions', icon: 'trending-up', route: '/employee-records/actions', group: 'teamPeople' },
      { label: 'teamLeavers', icon: 'door-exit', route: '/employee-records/leavers', group: 'teamPeople' },
      { label: 'provisioning', icon: 'devices', route: '/employee-records/provisioning', group: 'teamPeople' },
      { label: 'teamRequisitions', icon: 'user-plus', route: '/recruitment/requisitions', group: 'teamHiring' },
      { label: 'teamCandidates', icon: 'users-plus', route: '/recruitment/applications', group: 'teamHiring' },
      { label: 'teamOnboarding', icon: 'user-check', route: '/recruitment/onboarding', group: 'teamHiring' },
    ],
  },

  // ======================================================================= HR work
  {
    id: 'hrHome',
    workspace: 'hr',
    roles: HR,
    expandedByDefault: true,
    items: [
      { label: 'companyDashboard', icon: 'chart-histogram', route: '/dashboard/company' },
      { label: 'hrRequestsHub', icon: 'files', route: '/hub/hrRequests' },
      { label: 'allPendingRequests', icon: 'list-search', route: '/request-management/all-pending-requests', group: 'hrApprovals' },
      { label: 'inactiveApproval', icon: 'list-search', route: '/request-management/inactive-approval', group: 'hrApprovals' },
    ],
  },
  {
    id: 'employeeRequests',
    workspace: 'hr',
    roles: HR,
    items: [
      { label: 'requestForEmployee', icon: 'user-plus', route: '/requests/hr', hub: 'hrRequests', hubGroup: 'selfServiceTypes' },
      { label: 'allAttendanceCorrections', icon: 'fingerprint', route: '/requests/hr/attendanceCorrection', hub: 'hrRequests', hubGroup: 'selfServiceTypes' },
      { label: 'allOvertime', icon: 'clock-plus', route: '/requests/hr/overtime', hub: 'hrRequests', hubGroup: 'selfServiceTypes' },
      { label: 'allLeaves', icon: 'beach', route: '/hr/all-leaves', hub: 'hrRequests', hubGroup: 'timeOff' },
      { label: 'allExcuses', icon: 'clock-hour-4', route: '/hr/all-excuse', hub: 'hrRequests', hubGroup: 'timeOff' },
      { label: 'allBusinessTrips', icon: 'plane', route: '/hr/all-business-trip', hub: 'hrRequests', hubGroup: 'travel' },
      { label: 'allVisaExit', icon: 'plane-departure', route: '/hr/all-reentry-visa', hub: 'hrRequests', hubGroup: 'travel' },
      { label: 'allTraining', icon: 'school', route: '/hr/all-training', hub: 'hrRequests', hubGroup: 'career' },
      { label: 'allLetters', icon: 'mail-opened', route: '/hr/all-letters', hub: 'hrRequests', hubGroup: 'career' },
      { label: 'allTransfers', icon: 'transfer', route: '/hr/all-transfer-workers', hub: 'hrRequests', hubGroup: 'career' },
      { label: 'allExpenses', icon: 'receipt-2', route: '/hr/all-expenses', hub: 'hrRequests', hubGroup: 'money' },
      { label: 'allBankInstallation', icon: 'building-bank', route: '/hr/all-bank-installation', hub: 'hrRequests', hubGroup: 'money' },
      { label: 'allResignations', icon: 'door-exit', route: '/hr/all-resignation', hub: 'hrRequests', hubGroup: 'leaving' },
      { label: 'allClearance', icon: 'clipboard-check', route: '/hr/all-clearance', hub: 'hrRequests', hubGroup: 'leaving' },
    ],
  },
  {
    id: 'attendanceHr',
    workspace: 'hr',
    roles: HR,
    items: [
      { label: 'attendanceDaily', icon: 'calendar-stats', route: '/attendance/attendance-report', group: 'hrAttendance' },
      { label: 'attendanceAll', icon: 'list-details', route: '/attendance/all-users-attendance-list', group: 'hrAttendance' },
      { label: 'attendanceTracker', icon: 'fingerprint', route: '/attendance/all-users-attendance-tracker', group: 'hrAttendance' },
      { label: 'leaveBalance', icon: 'scale', route: '/reports/leave-balance', group: 'hrAttendance' },
      { label: 'timesheetsHr', icon: 'calendar-check', route: '/timesheet/team', group: 'hrTime' },
      { label: 'shiftRoster', icon: 'layout-grid', route: '/shifts/roster', group: 'hrTime' },
    ],
  },
  {
    id: 'employeeRecords',
    workspace: 'hr',
    roles: HR,
    items: [
      { label: 'employeeDocuments', icon: 'id', route: '/employee-records/documents', group: 'hrRecords' },
      { label: 'employeeContracts', icon: 'file-certificate', route: '/employee-records/contracts', group: 'hrRecords' },
      { label: 'probations', icon: 'hourglass', route: '/employee-records/probation', group: 'hrRecords' },
      { label: 'employeeActions', icon: 'trending-up', route: '/employee-records/actions', group: 'hrRecords' },
      { label: 'leavers', icon: 'door-exit', route: '/employee-records/leavers', group: 'hrRecords' },
      { label: 'provisioningHr', icon: 'devices', route: '/employee-records/provisioning', group: 'hrRecords' },
    ],
  },
  {
    id: 'performanceHr',
    workspace: 'hr',
    roles: HR,
    items: [
      { label: 'goalsHr', icon: 'target', route: '/performance/team-goals', group: 'hrPerformance' },
      { label: 'idpsHr', icon: 'stairs-up', route: '/performance/idps', group: 'hrPerformance' },
      { label: 'pipsHr', icon: 'lifebuoy', route: '/performance/pips', group: 'hrPerformance' },
      { label: 'competenciesHr', icon: 'brain', route: '/performance/employee-competencies', group: 'hrPerformance' },
      { label: 'learningHr', icon: 'school', route: '/learning/team', group: 'hrLearning', keywords: 'training تدريب' },
      { label: 'coursesHr', icon: 'books', route: '/learning/admin/courses', group: 'hrLearning', keywords: 'catalog courses دورات' },
      { label: 'sessionsHr', icon: 'calendar-event', route: '/learning/admin/sessions', group: 'hrLearning' },
      { label: 'learningPlansHr', icon: 'checklist', route: '/learning/admin/plans', group: 'hrLearning', keywords: 'mandatory compliance إلزامي' },
      { label: 'learningRecordsHr', icon: 'certificate', route: '/learning/admin/records', group: 'hrLearning', keywords: 'record import سجل' },
      { label: 'employeeGoals', icon: 'target', route: '/performance/plan', hidden: true },
    ],
  },
  {
    id: 'recruitment',
    workspace: 'hr',
    roles: RECRUITMENT_TEAM,
    items: [
      { label: 'recruitmentDashboard', icon: 'chart-pie', route: '/recruitment/dashboard' },
      { label: 'requisitions', icon: 'file-plus', route: '/recruitment/requisitions', group: 'recPipeline' },
      { label: 'jobOpenings', icon: 'speakerphone', route: '/recruitment/openings', group: 'recPipeline' },
      { label: 'applications', icon: 'layout-kanban', route: '/recruitment/applications', group: 'recPipeline' },
      { label: 'candidates', icon: 'user-search', route: '/recruitment/candidates', group: 'recTalent' },
      { label: 'talentPool', icon: 'users-group', route: '/recruitment/talent', group: 'recTalent' },
      { label: 'jobOffers', icon: 'file-certificate', route: '/recruitment/offers', group: 'recOffers' },
      { label: 'hires', icon: 'id-badge-2', route: '/recruitment/hiring', group: 'recOffers' },
      { label: 'onboardingPlans', icon: 'user-check', route: '/recruitment/onboarding', group: 'recOffers' },
      { label: 'manpowerPlans', icon: 'chart-dots-3', route: '/recruitment/plans', roles: HR },
    ],
  },
  {
    id: 'organization',
    workspace: 'hr',
    roles: HR,
    items: [
      { label: 'orgChart', icon: 'hierarchy-2', route: '/organization/chart', group: 'org' },
      { label: 'departments', icon: 'building-community', route: '/organization/department', group: 'org' },
      { label: 'businessUnits', icon: 'briefcase', route: '/organization/businessUnit', group: 'org' },
      { label: 'jobPositions', icon: 'id-badge-2', route: '/organization/position', group: 'org' },
      { label: 'holidays', icon: 'calendar-event', route: '/organization/holiday', group: 'org' },
    ],
  },

  // ======================================================================= administration
  {
    id: 'administration',
    workspace: 'admin',
    roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.ITSupport, RolesEnum.SuperAdmin],
    expandedByDefault: true,
    items: [
      { label: 'platformDashboard', icon: 'building-skyscraper', route: '/dashboard/platform', roles: [RolesEnum.SuperAdmin] },
      { label: 'settingsHub', icon: 'settings', route: '/hub/settings', roles: HR },
      { label: 'users', icon: 'users', route: '/users/list', roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.ITSupport], group: 'people' },
      { label: 'timeKeepers', icon: 'user-cog', route: '/users/users-time-keeper-list', roles: HR, group: 'people' },
      { label: 'workflows', icon: 'git-branch', route: '/workflow-management/list', roles: HR, group: 'workflowAdmin' },
      { label: 'workflowAnalytics', icon: 'chart-histogram', route: '/system/workflow-analytics', roles: HR, group: 'workflowAdmin' },
      { label: 'allDelegations', icon: 'arrows-exchange', route: '/workflow/admin/delegations', roles: HR, group: 'workflowAdmin' },
      { label: 'auditLog', icon: 'history', route: '/system/audit-log', roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin], group: 'system' },
      { label: 'backgroundJobs', icon: 'list-check', route: '/system/background-jobs', roles: [RolesEnum.SuperAdmin], group: 'system' },
    ],
  },
  {
    // cards of the settings hub (/hub/settings)
    id: 'settings',
    workspace: 'admin',
    roles: HR,
    items: [
      { label: 'companySettings', icon: 'adjustments-horizontal', route: '/settings/company', roles: ADMINS, hub: 'settings', hubGroup: 'company', keywords: 'erp dynamics' },
      { label: 'basicSettings', icon: 'settings', route: '/settings/basic-settings', hub: 'settings', hubGroup: 'company' },
      { label: 'branches', icon: 'building', route: '/branches/branches-list', hub: 'settings', hubGroup: 'company' },
      { label: 'dashboardSettings', icon: 'layout-board', route: '/settings/dashboard-settings', hub: 'settings', hubGroup: 'company' },
      { label: 'leaveTypes', icon: 'beach', route: '/request-types/leave', hub: 'settings', hubGroup: 'requestTypes' },
      { label: 'permissionTypes', icon: 'tags', route: '/permissions/permission-type-list', hub: 'settings', hubGroup: 'requestTypes' },
      { label: 'travelTypes', icon: 'plane', route: '/request-types/travel', hub: 'settings', hubGroup: 'requestTypes' },
      { label: 'trainingTypes', icon: 'school', route: '/request-types/training', hub: 'settings', hubGroup: 'requestTypes' },
      { label: 'resignationTypes', icon: 'door-exit', route: '/request-types/resignation', hub: 'settings', hubGroup: 'requestTypes' },
      { label: 'loanTypes', icon: 'cash', route: '/request-types/loan', hub: 'settings', hubGroup: 'requestTypes' },
      { label: 'expenseTypes', icon: 'receipt', route: '/request-types/expense', hub: 'settings', hubGroup: 'requestTypes' },
      { label: 'shifts', icon: 'clock-play', route: '/work-shifts/work-shifts-list', hub: 'settings', hubGroup: 'attendance' },
      { label: 'shiftRotations', icon: 'repeat', route: '/shifts/setup', hub: 'settings', hubGroup: 'attendance' },
      { label: 'shiftAssignments', icon: 'users-group', route: '/shifts/assignments', hub: 'settings', hubGroup: 'attendance' },
      { label: 'documentTypes', icon: 'file-text', route: '/request-types/documentType', hub: 'settings', hubGroup: 'employees' },
      { label: 'probationCriteria', icon: 'list-check', route: '/request-types/probationCriterion', hub: 'settings', hubGroup: 'employees' },
      { label: 'salaryCodes', icon: 'coins', route: '/request-types/salaryCode', hub: 'settings', hubGroup: 'employees', keywords: 'salary allowance راتب بدل' },
      { label: 'evaluationCycles', icon: 'refresh-dot', route: '/evaluation/admin/cycles', hub: 'settings', hubGroup: 'evaluation' },
      { label: 'evaluationTemplates', icon: 'template', route: '/evaluation/admin/templates', hub: 'settings', hubGroup: 'evaluation' },
      { label: 'evaluationCompetencies', icon: 'target-arrow', route: '/evaluation/admin/competencies', hub: 'settings', hubGroup: 'evaluation' },
      { label: 'goalCycles', icon: 'target', route: '/performance/setup/cycles', hub: 'settings', hubGroup: 'evaluation', keywords: 'goals okr أهداف' },
      { label: 'competencyFramework', icon: 'brain', route: '/performance/setup/competencies', hub: 'settings', hubGroup: 'evaluation' },
      { label: 'jobProfiles', icon: 'briefcase', route: '/performance/setup/job-profiles', hub: 'settings', hubGroup: 'evaluation' },
      { label: 'screeningTemplates', icon: 'list-check', route: '/recruitment/setup/screening', hub: 'settings', hubGroup: 'recruitment' },
      { label: 'offerTemplates', icon: 'template', route: '/recruitment/setup/offer-templates', hub: 'settings', hubGroup: 'recruitment' },
      { label: 'preEmploymentChecklists', icon: 'checklist', route: '/recruitment/setup/pre-employment', hub: 'settings', hubGroup: 'recruitment' },
      { label: 'onboardingSetup', icon: 'settings-check', route: '/recruitment/setup/onboarding', hub: 'settings', hubGroup: 'recruitment' },
      { label: 'messageTemplates', icon: 'mail-cog', route: '/recruitment/setup/messages', hub: 'settings', hubGroup: 'recruitment' },
      { label: 'mobileAppSettings', icon: 'device-mobile', route: '/settings/mobile-app-settings', hub: 'settings', hubGroup: 'platform' },
      { label: 'smsSettings', icon: 'message-2', route: '/settings/sms-settings', hub: 'settings', hubGroup: 'platform' },
      { label: 'paypalSettings', icon: 'credit-card', route: '/settings/paypal-settings', hub: 'settings', hubGroup: 'platform' },
      { label: 'blog', icon: 'article', route: '/settings/blog', roles: [RolesEnum.Admin], hub: 'settings', hubGroup: 'platform' },
    ],
  },
];
