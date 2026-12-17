import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { AuthService } from 'src/app/services/business/auth.service';
import { CompanySettingsController } from 'src/base/APIs/CompanySettingsController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { HttpService } from 'src/base/services/http.service';

/** Home page strip for company admins while the company setup is incomplete; links to /settings/setup. */
@Component({
  selector: 'app-setup-banner',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule],
  template: `
    <a class="sb" *ngIf="done !== null && done < total" routerLink="/settings/setup">
      <i-tabler name="checklist" class="sb-icon"></i-tabler>
      <span class="sb-text">{{ 'companySetup.banner' | translate: { done: done, total: total } }}</span>
      <span class="sb-bar"><span [style.width.%]="(done / total) * 100"></span></span>
      <span class="sb-action">{{ 'companySetup.bannerAction' | translate }}</span>
    </a>
  `,
  styles: [
    `
      .sb { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; margin-bottom: 16px; border-radius: 14px;
        background: color-mix(in srgb, var(--brand-warning) 12%, #fff); border: 1px solid color-mix(in srgb, var(--brand-warning) 35%, transparent);
        color: var(--brand-text); text-decoration: none; }
      .sb:hover { border-color: var(--brand-warning-dark); }
      .sb-icon { color: var(--brand-warning-dark); }
      .sb-text { font-weight: 600; flex: 1; min-width: 200px; }
      .sb-bar { width: 140px; height: 6px; border-radius: 3px; background: rgba(0,0,0,.08); overflow: hidden;
        span { display: block; height: 100%; background: var(--brand-warning-dark); } }
      .sb-action { font-weight: 600; color: var(--brand-primary); }
    `,
  ],
})
export class SetupBannerComponent implements OnInit {
  done: number | null = null;
  total = 0;

  constructor(private http: HttpService, private auth: AuthService) {}

  ngOnInit(): void {
    if (!this.auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.SuperAdmin])) return;
    this.http.GET(CompanySettingsController.setupChecklist).subscribe((res) => {
      if (!res?.isSuccess) return;
      this.done = res.data?.done ?? null;
      this.total = res.data?.total ?? 0;
    });
  }
}
