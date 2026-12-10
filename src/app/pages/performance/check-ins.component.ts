import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfNoteDialogComponent } from './perf-shared.component';
import { CheckIn, EmployeeCompetencies, Goal, GoalPlan, PerfPerson, listOf, todayYmd, withDetails, ymd } from './performance.models';

/**
 * Check-ins (one-to-one meetings).
 *   /performance/my-check-ins     what my manager recorded with me (I acknowledge and comment)
 *   /performance/team-check-ins   what I recorded with my team (?userId= one employee)
 */
@Component({
  selector: 'app-check-ins',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar" *ngIf="team">
          <span class="muted-text" *ngIf="userId">{{ 'perf.oneEmployee' | translate }}</span>
          <a mat-button *ngIf="userId" routerLink="/performance/team-check-ins"><mat-icon>close</mat-icon>{{ 'perf.allTeam' | translate }}</a>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" type="button" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'perf.newCheckIn' | translate }}</button>
        </div>
        <div class="note" *ngIf="!team"><mat-icon>info</mat-icon>{{ 'perf.myCheckInsHint' | translate }}</div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let c of rows">
            <div class="c-top">
              <span class="c-title">{{ team ? c.employee.name : c.managerName }}</span>
              <span class="pst" [ngClass]="c.acknowledgedAt ? 'ok' : 'warn'">{{ (c.acknowledgedAt ? 'perf.acknowledged' : 'perf.notAcknowledged') | translate }}</span>
            </div>
            <div class="c-meta">{{ c.meetingDate | date: 'yyyy-MM-dd' }}<ng-container *ngIf="c.goalTitle"> · <mat-icon class="tiny-ic">flag</mat-icon>{{ c.goalTitle }}</ng-container></div>
            <div class="pre">{{ c.summary }}</div>
            <div *ngIf="c.actionItems"><b class="small">{{ 'perf.actionItems' | translate }}</b><div class="pre small">{{ c.actionItems }}</div></div>
            <div class="callout" *ngIf="c.employeeComment"><b>{{ 'perf.employeeComment' | translate }}</b>{{ c.employeeComment }}</div>
            <div class="c-actions">
              <button mat-flat-button color="primary" *ngIf="c.isMine && !c.acknowledgedAt" (click)="acknowledge(c)">{{ 'perf.acknowledge' | translate }}</button>
              <button mat-button *ngIf="c.canEdit" (click)="edit(c)"><mat-icon>edit</mat-icon>{{ 'actions.edit' | translate }}</button>
              <button mat-button color="warn" *ngIf="c.canEdit" (click)="remove(c)"><mat-icon>delete_outline</mat-icon>{{ 'actions.delete' | translate }}</button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'perf.noCheckIns' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class CheckInsComponent implements OnInit {
  team = false;
  userId: number | null = null;
  all: CheckIn[] = [];
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.team = this.route.snapshot.data['mode'] === 'team';
    this.route.queryParamMap.subscribe((p) => {
      this.userId = +(p.get('userId') ?? 0) || null;
      this.load();
    });
  }

  /** team page: the meetings I recorded; my page: the meetings about me */
  get rows(): CheckIn[] {
    return this.all.filter((c) => (this.team ? !c.isMine : c.isMine));
  }

  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.checkIns, this.userId ? [{ key: 'userId', value: this.userId }] : []).subscribe((r) => {
      this.loading = false;
      this.all = listOf<CheckIn>(r);
    });
  }

  edit(c: CheckIn | null): void {
    this.dialog
      .open(CheckInDialogComponent, { data: { checkIn: c, userId: this.userId }, width: '640px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((ok) => ok && this.load());
  }

  acknowledge(c: CheckIn): void {
    this.dialog
      .open(PerfNoteDialogComponent, { data: { title: 'perf.acknowledge', label: 'perf.employeeComment', hint: 'perf.acknowledgeHint', confirm: 'perf.acknowledge' }, width: '520px' })
      .afterClosed()
      .subscribe((comment) => {
        if (comment === undefined) return;
        this.http.POST(PerformanceController.acknowledgeCheckIn, { id: c.id, comment: comment || null }).subscribe((r) => this.alert.fromResponse(r) && this.load());
      });
  }

  async remove(c: CheckIn): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmDeleteCheckIn', {}, 'actions.delete', true))) return;
    this.http.POST(PerformanceController.deleteCheckIn, c.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.load());
  }
}

@Component({
  selector: 'app-check-in-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.checkIn ? 'perf.editCheckIn' : 'perf.newCheckIn') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-perf-person-picker *ngIf="!data.checkIn && !data.userId" (picked)="pick($event)"></app-perf-person-picker>
      <div class="worker m-b-12" *ngIf="data.checkIn">{{ data.checkIn.employee.name }}</div>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.meetingDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.meetingDate" [max]="today" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.aboutGoal' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.goalId">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let g of goals" [value]="g.id">{{ g.title }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.discussed' | translate }}</mat-label>
        <textarea matInput rows="5" [(ngModel)]="v.summary" maxlength="3000" required></textarea>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.actionItems' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="v.actionItems" maxlength="2000"></textarea>
      </mat-form-field>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class CheckInDialogComponent {
  readonly today = todayYmd();
  userId: number | null;
  goals: Goal[] = [];
  v: any;
  error = '';
  saving = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<CheckInDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { checkIn: CheckIn | null; userId: number | null }
  ) {
    const c = data.checkIn;
    this.userId = c?.employee.id ?? data.userId ?? null;
    this.v = { meetingDate: c ? ymd(c.meetingDate) : this.today, goalId: c?.goalId ?? null, summary: c?.summary ?? '', actionItems: c?.actionItems ?? '' };
    if (this.userId) this.loadGoals();
  }

  pick(p: PerfPerson | null): void {
    this.userId = p?.id ?? null;
    this.goals = [];
    this.v.goalId = null;
    if (this.userId) this.loadGoals();
  }

  /** goals of the employee's open plan */
  private loadGoals(): void {
    this.http.GET(PerformanceController.goalCycles).subscribe((r) => {
      const open = listOf<any>(r).find((c) => c.status === 'InProgress' || c.status === 'Review' || c.status === 'Planning');
      if (!open) return;
      this.http.GET(PerformanceController.planOf, [{ key: 'userId', value: this.userId }, { key: 'cycleId', value: open.id }]).subscribe((p) => {
        const plan: GoalPlan | null = p?.isSuccess ? p.data : null;
        this.goals = (plan?.goals ?? []).filter((g) => g.status !== 'Cancelled');
      });
    });
  }

  save(): void {
    this.error = '';
    if (!this.userId) this.error = 'records.pickEmployee';
    else if (!this.v.meetingDate) this.error = 'perf.dateRequired';
    else if (!this.v.summary?.trim()) this.error = 'perf.summaryRequired';
    if (this.error) return;
    this.saving = true;
    const body = { id: this.data.checkIn?.id ?? 0, userId: this.userId, meetingDate: this.v.meetingDate, goalId: this.v.goalId, summary: this.v.summary.trim(), actionItems: this.v.actionItems?.trim() || null };
    this.http.POST(PerformanceController.saveCheckIn, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}

/**
 * /performance/employee-competencies?userId= — required levels of the employee's job against his current
 * levels; the manager / HR sets the current level. Without userId: mine.
 */
@Component({
  selector: 'app-employee-competencies',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar" *ngIf="canPick">
          <div style="flex: 1 1 320px; max-width: 420px"><app-perf-person-picker (picked)="pick($event)"></app-perf-person-picker></div>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="data">
          <div class="perf-head">
            <div>
              <div class="who">{{ data.employee.name }} <small class="muted-text">{{ data.employee.code }}</small></div>
              <div class="muted-text small">{{ 'perf.job' | translate }}: {{ data.jobTitle || data.employee.jobName || '—' }}</div>
            </div>
          </div>
          <div class="note" *ngIf="!data.jobPositionId"><mat-icon>info</mat-icon>{{ 'perf.noJobProfile' | translate }}</div>
          <table class="lines" *ngIf="data.competencies.length; else none">
            <thead>
              <tr>
                <th>{{ 'perf.competency' | translate }}</th>
                <th>{{ 'perf.requiredLevel' | translate }}</th>
                <th>{{ 'perf.currentLevel' | translate }}</th>
                <th>{{ 'perf.gap' | translate }}</th>
                <th>{{ 'perf.note' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of data.competencies">
                <td>{{ c.competencyName }}</td>
                <td dir="ltr">{{ c.requiredLevel ?? '—' }}</td>
                <td style="width: 140px">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100" *ngIf="data.canAssess; else lvl">
                    <mat-select [(ngModel)]="c.currentLevel" (selectionChange)="assess(c.competencyId, $event.value, c.note)">
                      <mat-option [value]="null">—</mat-option>
                      <mat-option *ngFor="let l of levels" [value]="l">{{ l }}</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <ng-template #lvl><span dir="ltr">{{ c.currentLevel ?? '—' }}</span></ng-template>
                </td>
                <td><span class="gap-pill" [class.zero]="!c.gap" *ngIf="c.requiredLevel">{{ c.gap }}</span></td>
                <td class="small muted-text">{{ c.note }}<span *ngIf="c.assessedAt"> · {{ c.assessedAt | date: 'yyyy-MM-dd' }}</span></td>
              </tr>
            </tbody>
          </table>
          <ng-template #none><div class="empty">{{ 'perf.noCompetencies' | translate }}</div></ng-template>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class EmployeeCompetenciesComponent implements OnInit {
  readonly levels = [1, 2, 3, 4, 5];
  data: EmployeeCompetencies | null = null;
  loading = false;
  canPick = false;
  private userId: number | null = null;

  constructor(private http: HttpService, private alert: AlertService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.canPick = this.route.snapshot.data['mode'] === 'team';
    this.route.queryParamMap.subscribe((p) => {
      this.userId = +(p.get('userId') ?? 0) || null;
      if (this.userId || !this.canPick) this.load();
    });
  }

  pick(p: PerfPerson | null): void {
    if (!p) return;
    this.userId = p.id;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.employeeCompetencies, this.userId ? [{ key: 'userId', value: this.userId }] : []).subscribe((r) => {
      this.loading = false;
      this.data = r?.isSuccess ? r.data : null;
      if (!r?.isSuccess) this.alert.fromResponse(r);
    });
  }

  assess(competencyId: number, level: number | null, note?: string): void {
    this.http.POST(PerformanceController.assessCompetency, { userId: this.data!.employee.id, competencyId, level, note: note ?? null })
      .subscribe((r) => this.alert.fromResponse(r) && this.load());
  }
}
