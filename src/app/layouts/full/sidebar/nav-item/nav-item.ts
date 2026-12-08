/** Counters shown next to a menu item (see NavBadgeService). */
export type NavBadge = 'pendingApprovals' | 'myEvaluations';

export interface NavItem {
  /** Translation key under "nav.items." */
  label: string;
  /** Tabler icon name (https://tabler.io/icons) */
  icon: string;
  route: string;
  /** Visible when the user has any of these roles (empty / missing = everyone). */
  roles?: string[];
  badge?: NavBadge;
}

export interface NavSection {
  /** Stable id, also the translation key under "nav.sections." */
  id: string;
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
