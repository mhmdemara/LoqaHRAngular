import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { Subscription, filter } from 'rxjs';
import { NavCatalogService } from 'src/app/services/layout/nav-catalog.service';
import { DASHBOARDS, DASH_HUB_ROUTE, DashEntry, dashOf } from './dash-catalog';

/**
 * A strip on top of every dashboard (full layout): the other dashboards the user can open, one click away,
 * and "All dashboards". Hidden on pages that are not dashboards and when the user has only one.
 */
@Component({
  selector: 'app-dash-switcher',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule],
  template: `
    <nav class="dsw" *ngIf="current && list.length > 1" [attr.aria-label]="'dashHub.switcher' | translate">
      <a class="dsw__all" [routerLink]="hub">
        <i-tabler name="layout-grid" aria-hidden="true"></i-tabler>{{ 'dashHub.all' | translate }}
      </a>
      <span class="dsw__sep" aria-hidden="true"></span>
      <div class="dsw__list">
        <a *ngFor="let d of list" class="dsw__item" [routerLink]="d.route" [class.on]="d.key === current.key"
          [attr.aria-current]="d.key === current.key ? 'page' : null">
          <i-tabler [name]="d.icon" aria-hidden="true"></i-tabler>{{ 'dashHub.items.' + d.key + '.title' | translate }}
        </a>
      </div>
    </nav>
  `,
  styles: [
    `
      :host { display: block; }
      .dsw { display: flex; align-items: center; gap: 8px; margin: 0 0 14px; min-width: 0; }
      .dsw__all { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 7px 12px; border-radius: 10px; font-size: 13px;
        font-weight: 600; color: #fff; background: var(--brand-primary); text-decoration: none; }
      .dsw__all:hover { filter: brightness(1.08); }
      .dsw__sep { width: 1px; height: 22px; background: var(--brand-border); flex: none; }
      .dsw__list { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: thin; padding-bottom: 2px; min-width: 0; }
      .dsw__item { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 6px 11px; border-radius: 10px; font-size: 13px;
        color: var(--brand-text-muted); background: #fff; border: 1px solid var(--brand-border); text-decoration: none; white-space: nowrap; }
      .dsw__item:hover { color: var(--brand-primary); border-color: var(--brand-primary); }
      .dsw__item.on { color: var(--brand-primary); border-color: var(--brand-primary); background: color-mix(in srgb, var(--brand-primary) 8%, #fff); font-weight: 600; }
      a:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 2px; }
      i-tabler { width: 16px; height: 16px; }
    `,
  ],
})
export class DashSwitcherComponent implements OnInit, OnDestroy {
  current: DashEntry | undefined;
  list: DashEntry[] = [];
  readonly hub = DASH_HUB_ROUTE;
  private sub = new Subscription();

  constructor(private router: Router, private catalog: NavCatalogService) {}

  ngOnInit(): void {
    this.sub.add(this.catalog.pages$.subscribe(() => this.refresh()));
    this.sub.add(this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.refresh()));
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  private refresh(): void {
    const routes = new Set(this.catalog.pages.map((p) => p.route));
    const all = DASHBOARDS.filter((d) => routes.has(d.route));
    const here = dashOf(this.router.url);
    this.current = here && all.includes(here) ? here : undefined;
    // the page's own tabs (e.g. the HR reports) are already above it: list the other dashboards only
    const page = this.catalog.current();
    const tabs = page?.group ? this.catalog.groupPages(page.group, page.sectionId).map((p) => p.route) : [];
    this.list = tabs.length > 1 ? all.filter((d) => d === this.current || !tabs.includes(d.route)) : all;
  }
}
