/** Counters shown next to a menu item (see NavBadgeService). */
export type NavBadge = 'pendingApprovals' | 'myEvaluations';

/**
 * Workspaces split the menu so only one part of the system is listed at a time:
 *   me     everyone: my requests, self service, my approvals
 *   team   managers (users with employees under them)
 *   hr     HR / admin / recruiters: employee requests, attendance, records, recruitment, organization
 *   admin  users, approval workflows, audit, settings
 */
export type NavWorkspace = 'me' | 'team' | 'hr' | 'admin';

/** Hub pages (/hub/:id) list many setup / list pages as cards instead of menu lines. */
export type NavHub = 'settings' | 'hrRequests';

export interface NavItem {
  /** Translation key under "nav.items." */
  label: string;
  /** Tabler icon name (https://tabler.io/icons) */
  icon: string;
  route: string;
  /** Visible when the user has any of these roles (empty / missing = everyone). */
  roles?: string[];
  badge?: NavBadge;
  /**
   * Pages shown together as tabs above the page (one menu line for the whole group, labelled
   * "nav.groups.<group>"). The first item the user can open is the group's menu link.
   */
  group?: string;
  /** Not a menu line: the page is a card of this hub page (still found by the search and Ctrl+K). */
  hub?: NavHub;
  /** Card section inside the hub ("nav.hubGroups.<hubGroup>"). */
  hubGroup?: string;
  /** Not a menu line (reached from another page, e.g. one tab of "My requests"); still searchable. */
  hidden?: boolean;
  /** Extra words for the search (e.g. "vacation" for leaves). */
  keywords?: string;
}

export interface NavSection {
  /** Stable id, also the translation key under "nav.sections." */
  id: string;
  workspace: NavWorkspace;
  /** Section caption is hidden (e.g. the dashboard link at the top). */
  noCaption?: boolean;
  /** Visible when the user has any of these roles (empty / missing = everyone). */
  roles?: string[];
  /** Only for managers: users that have at least one employee under them. */
  requiresTeam?: boolean;
  /** Expanded the first time the menu is shown (afterwards the user's choice is remembered). */
  expandedByDefault?: boolean;
  items: NavItem[];
}

/** Icon of a tab group's menu line. */
export const NAV_GROUP_ICONS: Record<string, string> = {
  myEvaluation: 'star',
  approvals: 'checklist',
  teamAttendance: 'user-check',
  teamShifts: 'calendar-event',
  teamPeople: 'users',
  teamHiring: 'user-plus',
  hrApprovals: 'list-search',
  hrAttendance: 'calendar-stats',
  hrTime: 'calendar-check',
  hrRecords: 'folder-open',
  recPipeline: 'layout-kanban',
  recOffers: 'file-certificate',
  recTalent: 'users-group',
  org: 'hierarchy-2',
  people: 'users',
  workflowAdmin: 'git-branch',
  system: 'history',
};

export const WORKSPACE_ICONS: Record<NavWorkspace, string> = {
  me: 'user',
  team: 'users-group',
  hr: 'briefcase',
  admin: 'settings',
};
