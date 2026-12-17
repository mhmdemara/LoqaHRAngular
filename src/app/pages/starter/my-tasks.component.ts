import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { SetupBannerComponent } from './setup-banner.component';
import { Observable, catchError, map, of } from 'rxjs';
import { AuthService } from 'src/app/services/business/auth.service';
import { NavBadgeService } from 'src/app/services/layout/nav-badge.service';
import { ExitController, ProbationController, ProvisioningController } from 'src/base/APIs/EmployeeRecordsController';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { HttpService } from 'src/base/services/http.service';

interface TaskTile {
  id: string;
  icon: string;
  route: string;
  count: number;
  urgent?: boolean;
}

/**
 * "My tasks" on the home page: everything waiting for the user's action in one place (approvals,
 * evaluations, handover, exit interview, onboarding tasks, interviews to score, provisioning items,
 * probation evaluations of the team). Only what has something waiting is shown.
 */
@Component({
  selector: 'app-my-tasks',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule, SetupBannerComponent],
  template: `
    <!-- company admins: what the company still has to set up -->
    <app-setup-banner></app-setup-banner>
    <section class="mt" [attr.aria-label]="'myTasks.title' | translate">
      <div class="mt-head">
        <h3>{{ 'myTasks.title' | translate }}</h3>
        <span class="mt-total" *ngIf="total">{{ total }}</span>
      </div>
      <div class="mt-grid" *ngIf="visible.length; else none">
        <a class="mt-tile" *ngFor="let t of visible" [routerLink]="t.route" [class.urgent]="t.urgent">
          <span class="mt-icon"><i-tabler [name]="t.icon"></i-tabler></span>
          <span class="mt-text">
            <span class="mt-count">{{ t.count }}</span>
            <span class="mt-label">{{ 'myTasks.items.' + t.id | translate }}</span>
          </span>
          <i-tabler name="chevron-right" class="mt-go"></i-tabler>
        </a>
      </div>
      <ng-template #none>
        <div class="mt-none" *ngIf="loaded">
          <i-tabler name="circle-check"></i-tabler>{{ 'myTasks.none' | translate }}
        </div>
      </ng-template>
    </section>
  `,
  styles: [
    `
      .mt { margin-bottom: 20px; }
      .mt-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px;
        h3 { margin: 0; font-size: 17px; font-weight: 600; } }
      .mt-total { min-width: 24px; height: 24px; padding: 0 8px; border-radius: 12px; display: inline-grid; place-items: center;
        background: var(--brand-danger); color: #fff; font-size: 12px; font-weight: 700; }
      .mt-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
      .mt-tile { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 14px; background: #fff;
        border: 1px solid var(--brand-border); color: var(--brand-text); text-decoration: none; transition: border-color .15s, box-shadow .15s;
        &:hover { border-color: var(--brand-primary); box-shadow: 0 4px 14px rgba(0,0,0,.06); }
        &:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 1px; }
        &.urgent .mt-icon { background: color-mix(in srgb, var(--brand-danger) 12%, transparent); color: var(--brand-danger); } }
      .mt-icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0;
        background: var(--brand-secondary-lighter); color: var(--brand-primary);
        i-tabler { width: 22px; height: 22px; stroke-width: 1.75; } }
      .mt-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .mt-count { font-size: 20px; font-weight: 700; line-height: 1.1; }
      .mt-label { font-size: 13px; color: var(--brand-text-muted); }
      .mt-go { width: 18px; height: 18px; color: var(--brand-text-subtle); }
      :host-context([dir='rtl']) .mt-go { transform: scaleX(-1); }
      .mt-none { display: flex; align-items: center; gap: 8px; padding: 14px; border-radius: 14px; background: #fff;
        border: 1px dashed var(--brand-border); color: var(--brand-text-muted); font-size: 14px;
        i-tabler { width: 20px; height: 20px; color: var(--brand-success); } }
    `,
  ],
})
export class MyTasksComponent implements OnInit {
  tiles: TaskTile[] = [
    { id: 'approvals', icon: 'checklist', route: '/request-management/pending-requests-list', count: 0, urgent: true },
    { id: 'evaluations', icon: 'star', route: '/evaluation/my-evaluations', count: 0 },
    { id: 'exitInterview', icon: 'message-circle', route: '/employee-records/exit', count: 0 },
    { id: 'handover', icon: 'arrows-exchange', route: '/employee-records/exit', count: 0 },
    { id: 'onboarding', icon: 'list-check', route: '/recruitment/my-onboarding-tasks', count: 0 },
    { id: 'interviews', icon: 'calendar-user', route: '/recruitment/my-interviews', count: 0 },
    { id: 'provisioning', icon: 'devices', route: '/employee-records/provisioning', count: 0 },
    { id: 'probation', icon: 'hourglass', route: '/employee-records/probation', count: 0 },
  ];
  loaded = false;
  private destroyRef = inject(DestroyRef);

  constructor(private http: HttpService, private badges: NavBadgeService, private auth: AuthService) {}

  get visible(): TaskTile[] {
    return this.tiles.filter((t) => t.count > 0);
  }

  get total(): number {
    return this.visible.reduce((n, t) => n + t.count, 0);
  }

  ngOnInit(): void {
    this.badges.counters$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((c) => {
      this.set('approvals', c.pendingApprovals);
      this.set('evaluations', c.myEvaluations);
    });
    this.badges.refresh();

    const list = (url: string, params: QueryParamDTO[] = []): Observable<any[]> =>
      this.http.GET(url, params).pipe(
        map((r) => (r?.isSuccess && Array.isArray(r.data) ? r.data : [])),
        catchError(() => of([]))
      );

    this.http.GET(ExitController.myInterview).pipe(catchError(() => of(null))).subscribe((r) => this.set('exitInterview', r?.isSuccess && r.data ? 1 : 0));
    list(ExitController.myHandover).subscribe((rows) => this.set('handover', rows.filter((h) => h.canUpdate && h.status === 'Open').length));
    list(RecruitmentController.myOnboardingTasks, [{ key: 'filter', value: 'open' }]).subscribe((rows) => this.set('onboarding', rows.length));
    list(RecruitmentController.myInterviews, [{ key: 'filter', value: 'toevaluate' }]).subscribe((rows) => this.set('interviews', rows.length));
    list(ProvisioningController.myItems, [{ key: 'openOnly', value: true }]).subscribe((rows) => this.set('provisioning', rows.length));

    // managers (team) and HR: probations waiting for their evaluation
    const hr = this.auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR]);
    this.badges.hasTeam$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((team) => {
      if (!team && !hr) return;
      list(ProbationController.list, [{ key: 'status', value: 'InProgress' }]).subscribe((rows) => this.set('probation', rows.filter((p) => p.canEvaluate).length));
    });
    setTimeout(() => (this.loaded = true), 1200);
  }

  private set(id: string, count: number): void {
    const t = this.tiles.find((x) => x.id === id);
    if (t) t.count = count || 0;
  }
}
