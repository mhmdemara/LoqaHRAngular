import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AuthService } from 'src/app/services/business/auth.service';
import { HttpService } from 'src/base/services/http.service';
import { GoalCycle, GoalPlan, GoalPlanStatus, PerformanceSummary, listOf } from './performance.models';

/** /performance/my-goals — my goals of a cycle (the open cycle by default). */
@Component({
  selector: 'app-my-goals',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'perf.cycle' | translate }}</mat-label>
            <mat-select [(ngModel)]="cycleId" (selectionChange)="load()">
              <mat-option *ngFor="let c of cycles" [value]="c.id">{{ c.name }} · {{ ('perf.status.' + c.status) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <app-goal-plan *ngIf="plan" [plan]="plan" (changed)="load()"></app-goal-plan>
        <div class="empty" *ngIf="!loading && !plan">{{ 'perf.noCycle' | translate }}</div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class MyGoalsComponent implements OnInit {
  cycles: GoalCycle[] = [];
  cycleId: number | null = null;
  plan: GoalPlan | null = null;
  loading = false;

  constructor(private http: HttpService) {}

  ngOnInit(): void {
    this.http.GET(PerformanceController.goalCycles).subscribe((r) => (this.cycles = listOf<GoalCycle>(r)));
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.myPlan, this.cycleId ? [{ key: 'cycleId', value: this.cycleId }] : []).subscribe((r) => {
      this.loading = false;
      this.plan = r?.isSuccess ? r.data ?? null : null;
      if (this.plan && !this.cycleId) this.cycleId = this.plan.cycleId;
    });
  }
}

/** /performance/plan?userId=&cycleId= — an employee's goals (manager / HR). */
@Component({
  selector: 'app-plan-page',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <button mat-stroked-button type="button" (click)="back()"><mat-icon>arrow_back</mat-icon>{{ 'perf.backToTeam' | translate }}</button>
          <span class="spacer"></span>
          <a mat-button *ngIf="plan" [routerLink]="['/performance/team-check-ins']" [queryParams]="{ userId: plan.employee.id }">
            <mat-icon>forum</mat-icon>{{ 'perf.checkIns' | translate }}
          </a>
          <a mat-button *ngIf="plan" [routerLink]="['/performance/employee-competencies']" [queryParams]="{ userId: plan.employee.id }">
            <mat-icon>psychology</mat-icon>{{ 'perf.competencies' | translate }}
          </a>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <app-goal-plan *ngIf="plan" [plan]="plan" (changed)="load()"></app-goal-plan>
        <div class="ess-note error" *ngIf="error">{{ error }}</div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class PlanPageComponent implements OnInit {
  plan: GoalPlan | null = null;
  loading = false;
  error = '';
  private userId = 0;
  private cycleId = 0;

  constructor(private http: HttpService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((p) => {
      this.userId = +(p.get('userId') ?? 0);
      this.cycleId = +(p.get('cycleId') ?? 0);
      this.load();
    });
  }

  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.planOf, [{ key: 'userId', value: this.userId }, { key: 'cycleId', value: this.cycleId }]).subscribe((r) => {
      this.loading = false;
      this.plan = r?.isSuccess ? r.data : null;
      this.error = r?.isSuccess ? '' : r?.message ?? '';
    });
  }

  back(): void {
    this.router.navigate(['/performance/team-goals'], { queryParams: { cycleId: this.cycleId } });
  }
}

/** /performance/team-goals — goal plans of my team (HR: everyone) for a cycle. */
@Component({
  selector: 'app-team-goals',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'perf.cycle' | translate }}</mat-label>
            <mat-select [(ngModel)]="cycleId" (selectionChange)="load()">
              <mat-option *ngFor="let c of cycles" [value]="c.id">{{ c.name }} · {{ ('perf.status.' + c.status) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'records.status' | translate }}</mat-label>
            <mat-select [(ngModel)]="status">
              <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ ('perf.status.' + s) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md" *ngIf="isHr">
            <mat-label>{{ 'perf.department' | translate }}</mat-label>
            <input matInput [(ngModel)]="department" (keyup.enter)="load()" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'perf.searchEmployee' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

        <div class="tiles" *ngIf="sum">
          <div class="tile"><span class="v">{{ sum.employees }}</span><span class="l">{{ 'perf.employees' | translate }}</span></div>
          <div class="tile t-warning"><span class="v">{{ sum.plansDraft }}</span><span class="l">{{ 'perf.plansDraft' | translate }}</span></div>
          <div class="tile t-danger"><span class="v">{{ sum.plansSubmitted }}</span><span class="l">{{ 'perf.plansSubmitted' | translate }}</span></div>
          <div class="tile t-info"><span class="v">{{ sum.plansApproved }}</span><span class="l">{{ 'perf.plansApproved' | translate }}</span></div>
          <div class="tile t-success"><span class="v">{{ sum.plansRated }}</span><span class="l">{{ 'perf.plansRated' | translate }}</span></div>
          <div class="tile"><span class="v" dir="ltr">{{ sum.averageProgress == null ? '—' : (sum.averageProgress | number: '1.0-0') + '%' }}</span><span class="l">{{ 'perf.averageProgress' | translate }}</span></div>
          <div class="tile"><span class="v" dir="ltr">{{ sum.averageScore == null ? '—' : (sum.averageScore | number: '1.0-1') + '%' }}</span><span class="l">{{ 'perf.averageScore' | translate }}</span></div>
          <div class="tile t-danger"><span class="v">{{ sum.activePips }}</span><span class="l">{{ 'perf.activePips' | translate }}</span></div>
          <div class="tile t-info"><span class="v">{{ sum.idpsPendingApproval }}</span><span class="l">{{ 'perf.idpsPending' | translate }}</span></div>
          <div class="tile"><span class="v">{{ sum.checkInsLast30Days }}</span><span class="l">{{ 'perf.checkIns30' | translate }}</span></div>
        </div>

        <div class="table-responsive" *ngIf="rows.length; else none">
          <table mat-table [dataSource]="rows" class="w-100">
            <ng-container matColumnDef="employee">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.employee' | translate }}</th>
              <td mat-cell *matCellDef="let p">
                <div class="worker">{{ p.employee.name }}</div>
                <small class="muted-text">{{ p.employee.code }}<ng-container *ngIf="p.employee.jobName"> · {{ p.employee.jobName }}</ng-container></small>
              </td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.status' | translate }}</th>
              <td mat-cell *matCellDef="let p"><app-perf-status [s]="p.status"></app-perf-status></td>
            </ng-container>
            <ng-container matColumnDef="goals">
              <th mat-header-cell *matHeaderCellDef>{{ 'perf.goals' | translate }}</th>
              <td mat-cell *matCellDef="let p">
                {{ p.goalsCount }} <small class="muted-text" dir="ltr" [class.danger-text]="p.goalsCount && p.totalWeight !== 100">({{ p.totalWeight | number: '1.0-0' }}%)</small>
              </td>
            </ng-container>
            <ng-container matColumnDef="progress">
              <th mat-header-cell *matHeaderCellDef>{{ 'perf.progress' | translate }}</th>
              <td mat-cell *matCellDef="let p" style="min-width: 150px"><app-perf-meter [value]="p.overallProgress"></app-perf-meter></td>
            </ng-container>
            <ng-container matColumnDef="score">
              <th mat-header-cell *matHeaderCellDef>{{ 'perf.finalScore' | translate }}</th>
              <td mat-cell *matCellDef="let p" dir="ltr">{{ p.finalScore == null ? '—' : (p.finalScore | number: '1.0-1') + '%' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let p" class="t-end">
                <button mat-flat-button color="primary" *ngIf="p.canApprove || p.canRate" (click)="open(p)">
                  {{ (p.canApprove ? 'perf.review' : 'perf.rateGoals') | translate }}
                </button>
                <button mat-stroked-button *ngIf="!p.canApprove && !p.canRate" (click)="open(p)">{{ 'actions.view' | translate }}</button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols"></tr>
          </table>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ (cycles.length ? 'perf.noTeamPlans' : 'perf.noCycle') | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class TeamGoalsComponent implements OnInit {
  readonly cols = ['employee', 'status', 'goals', 'progress', 'score', 'actions'];
  readonly statuses: GoalPlanStatus[] = ['Draft', 'Submitted', 'Returned', 'Approved', 'SelfRated', 'Rated'];
  readonly isHr: boolean;
  cycles: GoalCycle[] = [];
  cycleId: number | null = null;
  sum: PerformanceSummary | null = null;
  status: GoalPlanStatus | '' = '';
  search = '';
  department = '';
  loading = false;

  constructor(private http: HttpService, private router: Router, private route: ActivatedRoute, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
  }

  ngOnInit(): void {
    const q = +(this.route.snapshot.queryParamMap.get('cycleId') ?? 0);
    if (q) this.cycleId = q;
    this.http.GET(PerformanceController.goalCycles).subscribe((r) => (this.cycles = listOf<GoalCycle>(r)));
    this.load();
  }

  get rows(): GoalPlan[] {
    const s = this.search.trim().toLowerCase();
    return (this.sum?.plans ?? []).filter(
      (p) => (!this.status || p.status === this.status) && (!s || p.employee.name.toLowerCase().includes(s) || (p.employee.code ?? '').toLowerCase().includes(s))
    );
  }

  load(): void {
    const params: any[] = [];
    if (this.cycleId) params.push({ key: 'cycleId', value: this.cycleId });
    if (this.department.trim()) params.push({ key: 'departmentCode', value: this.department.trim() });
    this.loading = true;
    this.http.GET(PerformanceController.summary, params).subscribe((r) => {
      this.loading = false;
      this.sum = r?.isSuccess ? r.data : null;
      if (this.sum?.cycleId && !this.cycleId) this.cycleId = this.sum.cycleId;
    });
  }

  open(p: GoalPlan): void {
    this.router.navigate(['/performance/plan'], { queryParams: { userId: p.employee.id, cycleId: p.cycleId } });
  }
}
