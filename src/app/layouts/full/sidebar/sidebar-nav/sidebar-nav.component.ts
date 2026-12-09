import { CommonModule } from '@angular/common';
import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { combineLatest, filter } from 'rxjs';
import { NavBadgeService, NavCounters } from 'src/app/services/layout/nav-badge.service';
import { MenuLine, MenuSection, NavCatalogService, NavPage, normalizeSearch } from 'src/app/services/layout/nav-catalog.service';
import { NavPrefsService } from 'src/app/services/layout/nav-prefs.service';
import { NavWorkspace, WORKSPACE_ICONS } from '../nav-item/nav-item';
import { navSections } from '../sidebar-data';

const STORAGE_KEY = 'ess.navExpanded.v2';
const MAX_RESULTS = 20;

/**
 * Side menu:
 *  - workspaces (me / my team / HR / administration): one part of the system listed at a time,
 *    switched automatically to the workspace of the page being opened
 *  - favorites (pinned with the star) and the last pages opened
 *  - collapsible sections (choice remembered); a tab group is one line
 *  - search over every page the user can open (also pages inside hubs and tabs)
 *  - counters, mini (icons only) mode
 */
@Component({
  selector: 'app-sidebar-nav',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, TablerIconsModule, MatTooltipModule],
  templateUrl: './sidebar-nav.component.html',
  styleUrls: ['./sidebar-nav.component.scss'],
})
export class SidebarNavComponent implements OnInit {
  /** Icons-only rail (desktop). */
  @Input() mini = false;
  /** Emitted after a link is chosen (closes the drawer on mobile). */
  @Output() navigated = new EventEmitter<void>();

  readonly wsIcons = WORKSPACE_ICONS;
  workspaces: NavWorkspace[] = [];
  workspace: NavWorkspace = 'me';
  sections: MenuSection[] = [];
  favorites: NavPage[] = [];
  recent: NavPage[] = [];
  counters: NavCounters = { pendingApprovals: 0, myEvaluations: 0 };
  expanded = new Set<string>();
  query = '';
  results: NavPage[] = [];
  private currentPage?: NavPage;
  private destroyRef = inject(DestroyRef);

  constructor(
    private router: Router,
    private badges: NavBadgeService,
    private catalog: NavCatalogService,
    private prefs: NavPrefsService,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.expanded = this.loadExpanded();

    combineLatest([this.badges.counters$, this.catalog.pages$, this.prefs.prefs$])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([counters]) => {
        this.counters = counters;
        this.build();
      });

    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.followPage());

    this.badges.refresh();
    this.followPage();
  }

  // ------------------------------------------------------------------ template helpers
  isOpen(s: MenuSection): boolean {
    return !!s.noCaption || this.expanded.has(s.id);
  }

  toggle(s: { id: string }): void {
    this.expanded.has(s.id) ? this.expanded.delete(s.id) : this.expanded.add(s.id);
    this.saveExpanded();
  }

  isActive(line: MenuLine): boolean {
    if (line.routes.some((r) => this.catalog.isActive(r))) return true;
    return !!this.currentPage?.hub && line.route === '/hub/' + this.currentPage.hub;
  }

  isPageActive(p: NavPage): boolean {
    return this.currentPage?.route === p.route;
  }

  lineBadge(line: MenuLine): number {
    return line.pages.reduce((n, p) => n + (p.badge ? this.counters[p.badge] ?? 0 : 0), 0);
  }

  pageBadge(p: NavPage): number {
    return p.badge ? this.counters[p.badge] ?? 0 : 0;
  }

  sectionBadge(s: MenuSection): number {
    return s.lines.reduce((n, l) => n + this.lineBadge(l), 0);
  }

  workspaceBadge(w: NavWorkspace): number {
    return this.catalog.menu(w).reduce((n, s) => n + this.sectionBadge(s), 0);
  }

  isFavorite(route: string): boolean {
    return this.prefs.isFavorite(route);
  }

  toggleFavorite(route: string, ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.prefs.toggleFavorite(route);
  }

  selectWorkspace(w: NavWorkspace): void {
    this.workspace = w;
    this.prefs.setWorkspace(w);
    this.sections = this.catalog.menu(w);
  }

  /** Where a page lives, shown under search results: "HR · Settings". */
  pathOf(p: NavPage): string {
    const parts = [this.translate.instant('nav.workspaces.' + p.workspace)];
    if (p.hub) parts.push(this.translate.instant('nav.items.' + (p.hub === 'settings' ? 'settingsHub' : 'hrRequestsHub')));
    else if (p.sectionKey) parts.push(this.translate.instant(p.sectionKey));
    return parts.join(' · ');
  }

  onSearch(): void {
    const q = normalizeSearch(this.query);
    if (!q) {
      this.results = [];
      return;
    }
    const seen = new Set<string>();
    this.results = this.catalog.pages
      .filter((p) => {
        const text = normalizeSearch(this.translate.instant('nav.items.' + p.label) + ' ' + (p.keywords ?? ''));
        if (!text.includes(q) || seen.has(p.route)) return false;
        seen.add(p.route);
        return true;
      })
      .slice(0, MAX_RESULTS);
  }

  onNavigate(): void {
    this.query = '';
    this.results = [];
    this.navigated.emit();
  }

  clearSearch(): void {
    this.query = '';
    this.results = [];
  }

  openFirstResult(): void {
    const first = this.results[0];
    if (!first) return;
    this.router.navigateByUrl(first.route);
    this.onNavigate();
  }

  trackLine = (_: number, l: MenuLine) => l.key;
  trackSection = (_: number, s: MenuSection) => s.id;
  trackPage = (_: number, p: NavPage) => p.route;

  // ------------------------------------------------------------------ internals
  private build(): void {
    this.workspaces = this.catalog.workspaces();
    const byRoute = (r: string) => this.catalog.pages.find((p) => p.route === r);
    this.favorites = this.prefs.prefs.favorites.map(byRoute).filter((p): p is NavPage => !!p);
    this.recent = this.prefs.prefs.recent
      .filter((r) => !this.prefs.isFavorite(r))
      .map(byRoute)
      .filter((p): p is NavPage => !!p);
    const saved = this.prefs.prefs.workspace;
    if (!this.workspaces.includes(this.workspace)) this.workspace = saved && this.workspaces.includes(saved) ? saved : this.workspaces[0] ?? 'me';
    this.sections = this.catalog.menu(this.workspace);
    this.followPage();
  }

  /** Switch to the workspace of the page being shown (when it is not in the current one) and open its section. */
  private followPage(): void {
    this.currentPage = this.catalog.current();
    const page = this.currentPage;
    if (!page) return;
    const inCurrent = this.sections.some((s) => s.lines.some((l) => this.isActive(l)));
    if (!inCurrent && page.workspace !== this.workspace && this.workspaces.includes(page.workspace)) {
      this.workspace = page.workspace;
      this.prefs.setWorkspace(page.workspace);
      this.sections = this.catalog.menu(page.workspace);
    }
    const section = this.sections.find((s) => s.lines.some((l) => this.isActive(l)));
    if (section && !this.expanded.has(section.id)) {
      this.expanded.add(section.id);
      this.saveExpanded();
    }
  }

  private loadExpanded(): Set<string> {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return new Set(JSON.parse(saved));
    } catch {}
    return new Set<string>(['recent', ...navSections.filter((s) => s.expandedByDefault).map((s) => s.id)]);
  }

  private saveExpanded(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.expanded]));
    } catch {}
  }
}
