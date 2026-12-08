import { CommonModule } from '@angular/common';
import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatTooltipModule } from '@angular/material/tooltip';
import { IsActiveMatchOptions, NavigationEnd, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { combineLatest, filter } from 'rxjs';
import { AuthService } from 'src/app/services/business/auth.service';
import { NavBadgeService, NavCounters } from 'src/app/services/layout/nav-badge.service';
import { NavItem, NavSection } from '../nav-item/nav-item';
import { navSections } from '../sidebar-data';

const STORAGE_KEY = 'ess.navExpanded';
const SEARCH_FROM = 15; // show the search box when the menu has more items than this
const MATCH: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };

interface VisibleSection extends NavSection {
  badgeTotal: number;
}

/**
 * Side menu: collapsible sections (choice remembered), search, counters, mini (icons only) mode.
 * Sections / items come from sidebar-data.ts and are filtered by role and by "has a team".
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

  sections: VisibleSection[] = [];
  counters: NavCounters = { pendingApprovals: 0, myEvaluations: 0 };
  expanded = new Set<string>();
  query = '';
  itemsCount = 0;

  private hasTeam = false;
  private destroyRef = inject(DestroyRef);

  constructor(
    private router: Router,
    private auth: AuthService,
    private badges: NavBadgeService,
    private translate: TranslateService
  ) {}

  get showSearch(): boolean {
    return !this.mini && this.itemsCount > SEARCH_FROM;
  }

  ngOnInit(): void {
    this.expanded = this.loadExpanded();

    combineLatest([this.badges.counters$, this.badges.hasTeam$])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([counters, hasTeam]) => {
        this.counters = counters;
        this.hasTeam = hasTeam;
        this.build();
      });

    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.openActiveSection());

    this.badges.refresh();
    this.openActiveSection();
  }

  // ------------------------------------------------------------------ template helpers
  isOpen(s: NavSection): boolean {
    return !!s.noCaption || !!this.query.trim() || this.expanded.has(s.id);
  }

  toggle(s: NavSection): void {
    this.expanded.has(s.id) ? this.expanded.delete(s.id) : this.expanded.add(s.id);
    this.saveExpanded();
  }

  isActive(item: NavItem): boolean {
    return this.router.isActive(item.route, MATCH);
  }

  badgeOf(item: NavItem): number {
    return item.badge ? this.counters[item.badge] ?? 0 : 0;
  }

  visibleItems(s: VisibleSection): NavItem[] {
    const q = normalize(this.query);
    if (!q) return s.items;
    return s.items.filter((i) => normalize(this.translate.instant('nav.items.' + i.label)).includes(q));
  }

  get noResults(): boolean {
    return !!this.query.trim() && this.sections.every((s) => !this.visibleItems(s).length);
  }

  onNavigate(): void {
    this.query = '';
    this.navigated.emit();
  }

  clearSearch(): void {
    this.query = '';
  }

  trackSection = (_: number, s: NavSection) => s.id;
  trackItem = (_: number, i: NavItem) => i.route;

  // ------------------------------------------------------------------ internals
  private build(): void {
    const can = (roles?: string[]) => !roles?.length || this.auth.checkIfRoleExists(roles);
    this.sections = navSections
      .filter((s) => can(s.roles) && (!s.requiresTeam || this.hasTeam))
      .map((s) => {
        const items = s.items.filter((i) => can(i.roles));
        return {
          ...s,
          items,
          badgeTotal: items.reduce((n, i) => n + (i.badge ? this.counters[i.badge] ?? 0 : 0), 0),
        };
      })
      .filter((s) => s.items.length);
    this.itemsCount = this.sections.reduce((n, s) => n + s.items.length, 0);
  }

  /** The section of the current page is always open. */
  private openActiveSection(): void {
    const active = this.sections.find((s) => s.items.some((i) => this.isActive(i)));
    if (active && !this.expanded.has(active.id)) {
      this.expanded.add(active.id);
      this.saveExpanded();
    }
  }

  private loadExpanded(): Set<string> {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return new Set(JSON.parse(saved));
    } catch {}
    return new Set(navSections.filter((s) => s.expandedByDefault).map((s) => s.id));
  }

  private saveExpanded(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.expanded]));
    } catch {}
  }
}

/** Case / Arabic-letter-form insensitive search text. */
function normalize(v: string): string {
  return (v ?? '')
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ً-ْ]/g, '');
}
