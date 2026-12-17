import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { Subscription } from 'rxjs';
import { NavCatalogService } from 'src/app/services/layout/nav-catalog.service';
import { DASHBOARDS, DASH_GROUPS, DashEntry, DashGroup } from './dash-catalog';

/**
 * /dashboard/all — every dashboard and analytics page the user can open, grouped (mine, my team, company,
 * HR reports, platform). Each card says what it answers and where its numbers come from.
 */
@Component({
  selector: 'app-dashboards-hub',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule],
  template: `
    <div class="dh">
      <header class="dh__head">
        <h1>{{ 'dashHub.title' | translate }}</h1>
        <p>{{ 'dashHub.intro' | translate }}</p>
      </header>

      <section class="dh__group" *ngFor="let g of groups">
        <h2>{{ 'dashHub.groups.' + g.id | translate }}</h2>
        <div class="dh__grid">
          <a class="dh__card" *ngFor="let d of g.items" [routerLink]="d.route">
            <span class="dh__icon"><i-tabler [name]="d.icon"></i-tabler></span>
            <span class="dh__body">
              <b>{{ 'dashHub.items.' + d.key + '.title' | translate }}</b>
              <span class="dh__desc">{{ 'dashHub.items.' + d.key + '.desc' | translate }}</span>
              <span class="dh__src"><i-tabler name="database" aria-hidden="true"></i-tabler>{{ 'dashHub.items.' + d.key + '.source' | translate }}</span>
            </span>
            <i-tabler name="chevron-right" class="dh__go" aria-hidden="true"></i-tabler>
          </a>
        </div>
      </section>

      <p class="dh__note">
        <i-tabler name="click" aria-hidden="true"></i-tabler>{{ 'dashHub.drillNote' | translate }}
      </p>
    </div>
  `,
  styles: [
    `
      .dh__head { margin-bottom: 18px; h1 { margin: 0 0 4px; font-size: 22px; font-weight: 700; } p { margin: 0; color: var(--brand-text-muted); max-width: 720px; } }
      .dh__group { margin-bottom: 20px; h2 { font-size: 14px; font-weight: 700; color: var(--brand-text-muted); margin: 0 0 10px; letter-spacing: .2px; } }
      .dh__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
      .dh__card { display: flex; align-items: flex-start; gap: 12px; padding: 16px; border-radius: 16px; background: #fff; border: 1px solid var(--brand-border);
        color: var(--brand-text); text-decoration: none; transition: border-color .15s, box-shadow .15s; }
      .dh__card:hover { border-color: var(--brand-primary); box-shadow: 0 4px 14px rgba(0,0,0,.06); }
      .dh__card:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 1px; }
      .dh__icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; flex: none;
        background: color-mix(in srgb, var(--brand-primary) 9%, #fff); color: var(--brand-primary); }
      .dh__body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; b { font-size: 15px; } }
      .dh__desc { font-size: 13px; color: var(--brand-text-muted); line-height: 1.5; }
      .dh__src { display: flex; align-items: flex-start; gap: 5px; font-size: 12px; color: var(--brand-text-subtle, var(--brand-text-muted)); margin-top: 2px;
        i-tabler { width: 14px; height: 14px; flex: none; margin-top: 1px; } }
      .dh__go { color: var(--brand-text-subtle, #9aa); flex: none; margin-top: 12px; }
      :host-context([dir='rtl']) .dh__go { transform: scaleX(-1); }
      .dh__note { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-radius: 12px; font-size: 13px; color: var(--brand-text-muted);
        background: color-mix(in srgb, var(--brand-primary) 5%, #fff); i-tabler { color: var(--brand-primary); flex: none; } }
    `,
  ],
})
export class DashboardsHubComponent implements OnInit, OnDestroy {
  groups: { id: DashGroup; items: DashEntry[] }[] = [];
  private sub = new Subscription();

  constructor(private catalog: NavCatalogService) {}

  ngOnInit(): void {
    this.sub.add(
      this.catalog.pages$.subscribe((pages) => {
        const routes = new Set(pages.map((p) => p.route));
        this.groups = DASH_GROUPS.map((id) => ({ id, items: DASHBOARDS.filter((d) => d.group === id && routes.has(d.route)) })).filter((g) => g.items.length);
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
