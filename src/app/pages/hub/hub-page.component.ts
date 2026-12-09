import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { combineLatest } from 'rxjs';
import { NavHub } from 'src/app/layouts/full/sidebar/nav-item/nav-item';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from 'src/app/pages/shared/shared.module';
import { NavCatalogService, NavPage, normalizeSearch } from 'src/app/services/layout/nav-catalog.service';
import { NavPrefsService } from 'src/app/services/layout/nav-prefs.service';

interface HubGroup {
  id: string;
  pages: NavPage[];
}

/**
 * /hub/settings, /hub/hrRequests — many setup / list pages as cards (grouped, searchable, can be pinned to
 * the menu), instead of long menu sections. Cards come from sidebar-data.ts (items with `hub`).
 */
@Component({
  selector: 'app-hub-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, TablerIconsModule, MaterialModule, SharedModule],
  template: `
    <app-page-header [subtitleKey]="'nav.hubs.' + hub"></app-page-header>

    <div class="hub-search">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [(ngModel)]="query" [placeholder]="'nav.hubs.search' | translate" autocomplete="off" />
      </mat-form-field>
    </div>

    <section class="hub-group" *ngFor="let g of visibleGroups">
      <h3 class="hub-title">{{ 'nav.hubGroups.' + g.id | translate }}</h3>
      <div class="hub-grid">
        <a class="hub-card" *ngFor="let p of g.pages" [routerLink]="p.route">
          <span class="hub-icon"><i-tabler [name]="p.icon"></i-tabler></span>
          <span class="hub-label">{{ 'nav.items.' + p.label | translate }}</span>
          <button type="button" class="hub-star" [class.on]="isFavorite(p)" (click)="pin(p, $event)"
            [attr.aria-label]="(isFavorite(p) ? 'nav.unpin' : 'nav.pin') | translate" [matTooltip]="(isFavorite(p) ? 'nav.unpin' : 'nav.pin') | translate">
            <i-tabler [name]="isFavorite(p) ? 'star-filled' : 'star'"></i-tabler>
          </button>
        </a>
      </div>
    </section>
    <div class="ess-note" *ngIf="!visibleGroups.length"><mat-icon>info</mat-icon>{{ 'nav.noResults' | translate }}</div>
  `,
  styles: [
    `
      .hub-search { max-width: 420px; margin-bottom: 18px; }
      .hub-group { margin-bottom: 22px; }
      .hub-title { font-size: 15px; font-weight: 600; margin: 0 0 10px; color: var(--brand-text); }
      .hub-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
      .hub-card { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 14px; background: #fff;
        border: 1px solid var(--brand-border); color: var(--brand-text); text-decoration: none; transition: border-color .15s, box-shadow .15s;
        &:hover { border-color: var(--brand-primary); box-shadow: 0 4px 14px rgba(0,0,0,.06); }
        &:hover .hub-star { opacity: 1; }
        &:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 1px; } }
      .hub-icon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; flex-shrink: 0;
        background: var(--brand-secondary-lighter); color: var(--brand-primary);
        i-tabler { width: 22px; height: 22px; stroke-width: 1.75; } }
      .hub-label { flex: 1; min-width: 0; font-size: 14px; font-weight: 500; }
      .hub-star { display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 8px; background: transparent;
        color: var(--brand-text-subtle); cursor: pointer; opacity: 0; transition: opacity .15s;
        i-tabler { width: 18px; height: 18px; }
        &.on { opacity: 1; color: var(--brand-warning); }
        &:focus-visible { opacity: 1; outline: 2px solid var(--brand-primary); } }
      @media (hover: none) { .hub-star { opacity: .6; } }
      .w-100 { width: 100%; }
    `,
  ],
})
export class HubPageComponent implements OnInit {
  hub: NavHub = 'settings';
  groups: HubGroup[] = [];
  query = '';
  private destroyRef = inject(DestroyRef);

  constructor(private route: ActivatedRoute, private catalog: NavCatalogService, private prefs: NavPrefsService, private translate: TranslateService) {}

  ngOnInit(): void {
    combineLatest([this.route.paramMap, this.catalog.pages$])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([p]) => {
        this.hub = (p.get('id') as NavHub) || 'settings';
        const groups: HubGroup[] = [];
        for (const page of this.catalog.hubPages(this.hub)) {
          const id = page.hubGroup ?? 'other';
          let g = groups.find((x) => x.id === id);
          if (!g) groups.push((g = { id, pages: [] }));
          if (!g.pages.some((x) => x.route === page.route)) g.pages.push(page);
        }
        this.groups = groups;
      });
  }

  get visibleGroups(): HubGroup[] {
    const q = normalizeSearch(this.query);
    if (!q) return this.groups;
    return this.groups
      .map((g) => ({
        ...g,
        pages: g.pages.filter((p) => normalizeSearch(this.translate.instant('nav.items.' + p.label) + ' ' + (p.keywords ?? '')).includes(q)),
      }))
      .filter((g) => g.pages.length);
  }

  isFavorite(p: NavPage): boolean {
    return this.prefs.isFavorite(p.route);
  }

  pin(p: NavPage, ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.prefs.toggleFavorite(p.route);
  }
}
