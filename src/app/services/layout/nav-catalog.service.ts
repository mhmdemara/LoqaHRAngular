import { Injectable } from '@angular/core';
import { IsActiveMatchOptions, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { NAV_GROUP_ICONS, NavHub, NavItem, NavSection, NavWorkspace } from 'src/app/layouts/full/sidebar/nav-item/nav-item';
import { navSections } from 'src/app/layouts/full/sidebar/sidebar-data';
import { AuthService } from 'src/app/services/business/auth.service';
import { NavBadgeService } from './nav-badge.service';

const MATCH: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };

/** A page the current user can open, with where it lives in the menu. */
export interface NavPage extends NavItem {
  sectionId: string;
  workspace: NavWorkspace;
  /** Section caption key, '' for caption-less sections. */
  sectionKey: string;
}

/** One line of the side menu: a page, or a tab group (opens its first page). */
export interface MenuLine {
  key: string;
  label: string;          // translation key
  icon: string;
  route: string;
  /** Routes that make the line active (all pages of a group). */
  routes: string[];
  pages: NavPage[];
}

export interface MenuSection {
  id: string;
  noCaption?: boolean;
  expandedByDefault?: boolean;
  lines: MenuLine[];
}

export const WORKSPACE_ORDER: NavWorkspace[] = ['me', 'team', 'hr', 'admin'];

/**
 * The pages the signed-in user can open (sidebar-data.ts filtered by role and "has a team"), and the views
 * built from them: menu of a workspace, tab group of a page, cards of a hub, current page.
 * Used by the side menu, the page tabs, the hub pages, the page header and the quick search (Ctrl+K).
 */
@Injectable({ providedIn: 'root' })
export class NavCatalogService {
  readonly pages$ = new BehaviorSubject<NavPage[]>([]);
  private hasTeam = false;

  constructor(private auth: AuthService, private router: Router, badges: NavBadgeService) {
    badges.hasTeam$.subscribe((t) => {
      this.hasTeam = t;
      this.rebuild();
    });
  }

  get pages(): NavPage[] {
    return this.pages$.value;
  }

  /** Call after login / role change. */
  rebuild(): void {
    const can = (roles?: string[]) => !roles?.length || this.auth.checkIfRoleExists(roles);
    const pages: NavPage[] = [];
    for (const s of navSections) {
      if (!can(s.roles) || (s.requiresTeam && !this.hasTeam)) continue;
      for (const i of s.items) {
        if (!can(i.roles)) continue;
        pages.push({ ...i, sectionId: s.id, workspace: s.workspace, sectionKey: s.noCaption ? '' : 'nav.sections.' + s.id });
      }
    }
    this.pages$.next(pages);
  }

  /** Workspaces with at least one menu line, in menu order. */
  workspaces(): NavWorkspace[] {
    return WORKSPACE_ORDER.filter((w) => this.menu(w).some((s) => s.lines.length));
  }

  /** The menu of one workspace: hidden / hub pages left out, each tab group as one line. */
  menu(workspace: NavWorkspace): MenuSection[] {
    const result: MenuSection[] = [];
    for (const s of navSections.filter((x) => x.workspace === workspace)) {
      const pages = this.pages.filter((p) => p.sectionId === s.id && !p.hidden && !p.hub);
      const lines: MenuLine[] = [];
      for (const p of pages) {
        if (!p.group) {
          lines.push({ key: p.route, label: 'nav.items.' + p.label, icon: p.icon, route: p.route, routes: [p.route], pages: [p] });
          continue;
        }
        if (lines.some((l) => l.key === 'group:' + p.group)) continue;
        const members = this.groupPages(p.group, s.id);
        if (members.length === 1) {
          lines.push({ key: p.route, label: 'nav.items.' + p.label, icon: p.icon, route: p.route, routes: [p.route], pages: [p] });
        } else {
          lines.push({
            key: 'group:' + p.group,
            label: 'nav.groups.' + p.group,
            icon: NAV_GROUP_ICONS[p.group] ?? p.icon,
            route: members[0].route,
            routes: members.map((m) => m.route),
            pages: members,
          });
        }
      }
      if (lines.length) result.push({ id: s.id, noCaption: s.noCaption, expandedByDefault: s.expandedByDefault, lines });
    }
    return result;
  }

  /** Pages of a tab group (only those the user can open; one entry per route). */
  groupPages(group: string, sectionId?: string): NavPage[] {
    const seen = new Set<string>();
    return this.pages.filter((p) => p.group === group && (!sectionId || p.sectionId === sectionId) && !seen.has(p.route) && seen.add(p.route));
  }

  hubPages(hub: NavHub): NavPage[] {
    return this.pages.filter((p) => p.hub === hub);
  }

  /** The page of the current url: the most specific route wins (/requests/leave before /requests). */
  current(): NavPage | undefined {
    let best: NavPage | undefined;
    for (const p of this.pages) {
      if (!this.router.isActive(p.route, MATCH)) continue;
      if (!best || p.route.length > best.route.length || (p.route.length === best.route.length && this.preferred(p, best))) best = p;
    }
    return best;
  }

  /**
   * A menu route is active on its own pages and the pages under it, unless one of those has its own menu line
   * (/dashboard is not active on /dashboard/company or /dashboard/all, /requests stays active on /requests/leave).
   */
  isActive(route: string): boolean {
    if (!this.router.isActive(route, MATCH)) return false;
    return !this.pages.some(
      (p) => !p.hidden && !p.hub && p.route !== route && p.route.startsWith(route + '/') && this.router.isActive(p.route, MATCH)
    );
  }

  /** Same route in two sections (e.g. probation in "my team" and "employee records"): the role section wins. */
  private preferred(a: NavPage, b: NavPage): boolean {
    const roleSection = (p: NavPage) => !!navSections.find((s) => s.id === p.sectionId)?.roles?.length;
    return roleSection(a) && !roleSection(b);
  }
}

/** Case / Arabic-letter-form insensitive search text. */
export function normalizeSearch(v: string): string {
  return (v ?? '')
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ً-ْ]/g, '');
}

export type { NavSection };
