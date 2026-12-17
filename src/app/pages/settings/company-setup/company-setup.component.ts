import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { CompanySettingsController } from 'src/base/APIs/CompanySettingsController';
import { HttpService } from 'src/base/services/http.service';

export interface SetupItem {
  key: string;
  ok: boolean;
  count?: number | null;
  route: string;
  optional?: boolean;
}

export interface SetupChecklist {
  items: SetupItem[];
  done: number;
  total: number;
}

const ICONS: Record<string, string> = {
  timeZone: 'world',
  email: 'mail',
  branches: 'building',
  leaveTypes: 'beach',
  holidays: 'calendar-event',
  workflows: 'git-branch',
  schedules: 'clock-play',
  managers: 'hierarchy-2',
  hrReport: 'report',
};

/**
 * /settings/setup — what the company still has to configure before the system behaves: each step says what is
 * missing and opens the screen that fixes it. Company admins.
 */
@Component({
  selector: 'app-company-setup',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule],
  template: `
    <div class="cs">
      <header class="cs-head">
        <div>
          <h2>{{ 'companySetup.title' | translate }}</h2>
          <p>{{ 'companySetup.intro' | translate }}</p>
        </div>
        <div class="cs-progress" *ngIf="data" role="progressbar" [attr.aria-valuenow]="data.done" aria-valuemin="0" [attr.aria-valuemax]="data.total">
          <span class="cs-count" dir="ltr">{{ data.done }} / {{ data.total }}</span>
          <span class="cs-bar"><span [style.width.%]="pct"></span></span>
        </div>
      </header>

      <div class="cs-done" *ngIf="data && data.done === data.total">
        <i-tabler name="circle-check"></i-tabler>{{ 'companySetup.allDone' | translate }}
      </div>

      <div class="cs-grid">
        <a class="cs-item" *ngFor="let i of items" [routerLink]="i.route" [class.ok]="i.ok" [class.optional]="i.optional">
          <span class="cs-icon"><i-tabler [name]="icon(i.key)"></i-tabler></span>
          <span class="cs-text">
            <span class="cs-title">
              {{ 'companySetup.items.' + i.key + '.title' | translate }}
              <small *ngIf="i.optional">{{ 'companySetup.optional' | translate }}</small>
            </span>
            <span class="cs-desc">
              {{ (i.ok ? 'companySetup.items.' + i.key + '.ok' : 'companySetup.items.' + i.key + '.todo') | translate: { count: i.count ?? 0 } }}
            </span>
          </span>
          <span class="cs-state" [attr.aria-label]="(i.ok ? 'companySetup.done' : 'companySetup.todo') | translate">
            <i-tabler [name]="i.ok ? 'circle-check' : 'chevron-right'"></i-tabler>
          </span>
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .cs-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 16px;
        h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; } p { margin: 0; color: var(--brand-text-muted); max-width: 640px; } }
      .cs-progress { display: flex; flex-direction: column; gap: 6px; min-width: 200px; }
      .cs-count { font-weight: 700; font-size: 18px; }
      .cs-bar { height: 8px; border-radius: 4px; background: var(--brand-border); overflow: hidden;
        span { display: block; height: 100%; background: var(--brand-success); border-radius: 4px; transition: width .3s; } }
      .cs-done { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-radius: 12px; margin-bottom: 12px;
        background: color-mix(in srgb, var(--brand-success) 10%, transparent); color: var(--brand-text);
        i-tabler { color: var(--brand-success); } }
      .cs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
      .cs-item { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 14px; background: #fff;
        border: 1px solid var(--brand-border); color: var(--brand-text); text-decoration: none; transition: border-color .15s, box-shadow .15s;
        &:hover { border-color: var(--brand-primary); box-shadow: 0 4px 14px rgba(0,0,0,.06); }
        &:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 1px; }
        &:not(.ok):not(.optional) { border-inline-start: 4px solid var(--brand-warning-dark); }
        &.ok .cs-state { color: var(--brand-success); } }
      .cs-icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0;
        background: var(--brand-secondary-lighter); color: var(--brand-primary); }
      .cs-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
      .cs-title { font-weight: 600; small { font-weight: 400; color: var(--brand-text-muted); margin-inline-start: 6px; } }
      .cs-desc { font-size: 13px; color: var(--brand-text-muted); }
      .cs-state { color: var(--brand-text-subtle); }
      :host-context([dir='rtl']) .cs-state i-tabler[name='chevron-right'] { transform: scaleX(-1); }
    `,
  ],
})
export class CompanySetupComponent implements OnInit {
  data: SetupChecklist | null = null;

  constructor(private http: HttpService) {}

  ngOnInit(): void {
    this.http.GET(CompanySettingsController.setupChecklist).subscribe((res) => {
      this.data = res?.isSuccess ? (res.data as SetupChecklist) : null;
    });
  }

  /** the missing steps first, then the done ones */
  get items(): SetupItem[] {
    const list = this.data?.items ?? [];
    return [...list.filter((i) => !i.ok), ...list.filter((i) => i.ok)];
  }

  get pct(): number {
    return this.data && this.data.total ? (this.data.done / this.data.total) * 100 : 0;
  }

  icon(key: string): string {
    return ICONS[key] ?? 'settings';
  }
}
