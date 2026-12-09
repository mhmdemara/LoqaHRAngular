import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { filter, merge } from 'rxjs';
import { NavBadgeService, NavCounters } from 'src/app/services/layout/nav-badge.service';
import { NavCatalogService, NavPage } from 'src/app/services/layout/nav-catalog.service';

/**
 * Tabs above a page that belongs to a tab group of the menu (e.g. Organization: chart, departments,
 * business units, positions, holidays): related pages are one click away, and the menu keeps one line.
 */
@Component({
  selector: 'app-page-tabs',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule],
  template: `
    <nav class="ptabs" *ngIf="tabs.length > 1" [attr.aria-label]="('nav.groups.' + group) | translate">
      <a *ngFor="let t of tabs" class="ptab" [routerLink]="t.route" [class.on]="t.route === current" [attr.aria-current]="t.route === current ? 'page' : null">
        <i-tabler [name]="t.icon"></i-tabler>
        <span>{{ 'nav.items.' + t.label | translate }}</span>
        <span class="ptab-badge" *ngIf="t.badge && counters[t.badge]">{{ counters[t.badge] }}</span>
      </a>
    </nav>
  `,
  styles: [
    `
      .ptabs {
        display: flex;
        gap: 4px;
        overflow-x: auto;
        margin: 0 0 14px;
        padding: 4px;
        border-radius: 12px;
        background: var(--brand-surface-soft);
        scrollbar-width: thin;
      }
      .ptab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
        padding: 7px 14px;
        border-radius: 9px;
        color: var(--brand-text-muted);
        font-size: 13.5px;
        text-decoration: none;
        white-space: nowrap;
        transition: background 0.15s, color 0.15s;
        i-tabler { width: 18px; height: 18px; stroke-width: 1.75; }
        &:hover { color: var(--brand-text); }
        &.on { background: #fff; color: var(--brand-primary); font-weight: 600; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
        &:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: -2px; }
      }
      .ptab-badge {
        min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; display: inline-grid; place-items: center;
        background: var(--brand-danger); color: #fff; font-size: 11px; font-weight: 600;
      }
    `,
  ],
})
export class PageTabsComponent implements OnInit {
  tabs: NavPage[] = [];
  group = '';
  current = '';
  counters: NavCounters = { pendingApprovals: 0, myEvaluations: 0 };
  private destroyRef = inject(DestroyRef);

  constructor(private router: Router, private catalog: NavCatalogService, private badges: NavBadgeService) {}

  ngOnInit(): void {
    merge(this.router.events.pipe(filter((e) => e instanceof NavigationEnd)), this.catalog.pages$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.update());
    this.badges.counters$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((c) => (this.counters = c));
  }

  private update(): void {
    const page = this.catalog.current();
    this.group = page?.group ?? '';
    this.current = page?.route ?? '';
    this.tabs = page?.group && !page.hub ? this.catalog.groupPages(page.group, page.sectionId) : [];
  }
}
