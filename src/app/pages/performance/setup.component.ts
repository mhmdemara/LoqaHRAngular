import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { GoalDialogComponent, GoalDialogData } from './goal-plan.component';
import { CYCLE_FLOW, Competency, CompetencyLevel, Goal, GoalCycle, GoalCycleStatus, JobCompetency, JobProfile, listOf, withDetails, ymd } from './performance.models';

/** /performance/setup/cycles — goal cycles, their stage, and the company / department goals of each. */
@Component({
  selector: 'app-goal-cycles',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <div class="note" style="margin: 0; flex: 1 1 380px"><mat-icon>info</mat-icon>{{ 'perf.cycleFlowHint' | translate }}</div>
          <button mat-flat-button color="primary" type="button" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'perf.newCycle' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let c of rows" [style.border-color]="c.id === selected?.id ? 'var(--brand-primary)' : null">
            <div class="c-top"><span class="c-title">{{ c.name }}</span><app-perf-status [s]="c.status"></app-perf-status></div>
            <div class="c-meta"><span class="nowrap">{{ c.startDate | date: 'yyyy-MM-dd' }} → {{ c.endDate | date: 'yyyy-MM-dd' }}</span>
              <ng-container *ngIf="c.planningDeadline"> · {{ 'perf.planningDeadline' | translate }}: <span class="nowrap">{{ c.planningDeadline | date: 'yyyy-MM-dd' }}</span></ng-container></div>
            <div class="c-meta">{{ 'perf.goalsRange' | translate: { min: c.minGoals, max: c.maxGoals } }} · {{ 'perf.scaleOf' | translate: { n: c.ratingScale } }}</div>
            <div class="c-meta">{{ 'perf.cyclePlans' | translate: { n: c.plansCount, approved: c.approvedCount, rated: c.ratedCount } }}</div>
            <div class="c-actions">
              <button mat-flat-button color="primary" *ngIf="next(c)" (click)="move(c, next(c)!)">
                <mat-icon>arrow_forward</mat-icon>{{ ('perf.moveTo.' + next(c)) | translate }}
              </button>
              <button mat-button *ngIf="prev(c)" (click)="move(c, prev(c)!)"><mat-icon>undo</mat-icon>{{ 'perf.backTo' | translate: { s: ('perf.status.' + prev(c)) | translate } }}</button>
              <button mat-stroked-button (click)="select(c)"><mat-icon>flag</mat-icon>{{ 'perf.orgGoals' | translate }}</button>
              <button mat-button *ngIf="c.status !== 'Closed'" (click)="edit(c)"><mat-icon>edit</mat-icon>{{ 'actions.edit' | translate }}</button>
              <button mat-button color="warn" *ngIf="c.status === 'Draft' && !c.plansCount" (click)="remove(c)"><mat-icon>delete_outline</mat-icon></button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'perf.noCycles' | translate }}</div></ng-template>

        <ng-container *ngIf="selected">
          <div class="perf-head m-t-24">
            <div class="who">{{ 'perf.orgGoals' | translate }} · {{ selected.name }}</div>
            <span class="spacer"></span>
            <button mat-flat-button color="primary" *ngIf="selected.status !== 'Closed'" (click)="editGoal(null)"><mat-icon>add</mat-icon>{{ 'perf.addGoal' | translate }}</button>
          </div>
          <table class="lines" *ngIf="goals.length; else noGoals">
            <thead>
              <tr><th>{{ 'perf.level' | translate }}</th><th>{{ 'perf.goal' | translate }}</th><th>{{ 'perf.measureType' | translate }}</th><th>{{ 'perf.alignedGoals' | translate }}</th><th></th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let g of goals">
                <td>{{ ('perf.goalLevel.' + g.level) | translate }}<small class="muted-text d-block" *ngIf="g.departmentCode">{{ g.departmentCode }}</small></td>
                <td><b>{{ g.title }}</b><div class="small muted-text" *ngIf="g.parentGoalTitle"><mat-icon class="tiny-ic">link</mat-icon>{{ g.parentGoalTitle }}</div></td>
                <td class="small">{{ ('perf.measure.' + g.measureType) | translate }}<div *ngIf="g.targetValue != null" class="muted-text">{{ 'perf.targetValue' | translate }}: <span dir="ltr">{{ g.targetValue | number: '1.0-2' }}</span> {{ g.unit }}</div></td>
                <td dir="ltr">{{ g.alignedCount }}</td>
                <td class="act">
                  <button mat-icon-button *ngIf="selected.status !== 'Closed'" (click)="editGoal(g)"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button color="warn" *ngIf="selected.status !== 'Closed' && !g.alignedCount" (click)="removeGoal(g)"><mat-icon>delete_outline</mat-icon></button>
                </td>
              </tr>
            </tbody>
          </table>
          <ng-template #noGoals><div class="empty">{{ 'perf.noOrgGoals' | translate }}</div></ng-template>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class GoalCyclesComponent implements OnInit {
  rows: GoalCycle[] = [];
  selected: GoalCycle | null = null;
  goals: Goal[] = [];
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.goalCycles).subscribe((r) => {
      this.loading = false;
      this.rows = listOf<GoalCycle>(r);
      if (this.selected) this.selected = this.rows.find((c) => c.id === this.selected!.id) ?? null;
    });
  }

  next(c: GoalCycle): GoalCycleStatus | null {
    const i = CYCLE_FLOW.indexOf(c.status);
    return i >= 0 && i < CYCLE_FLOW.length - 1 ? CYCLE_FLOW[i + 1] : null;
  }

  prev(c: GoalCycle): GoalCycleStatus | null {
    const i = CYCLE_FLOW.indexOf(c.status);
    return i > 0 && c.status !== 'Closed' ? CYCLE_FLOW[i - 1] : null;
  }

  async move(c: GoalCycle, status: GoalCycleStatus): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmMove.' + status, { name: c.name }))) return;
    this.http.POST(PerformanceController.goalCycleStatus, { id: c.id, status }).subscribe((r) => this.alert.fromResponse(r) && this.load());
  }

  edit(c: GoalCycle | null): void {
    this.dialog.open(GoalCycleDialogComponent, { data: c, width: '640px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async remove(c: GoalCycle): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmDeleteCycle', { name: c.name }, 'actions.delete', true))) return;
    this.http.POST(PerformanceController.deleteGoalCycle, c.id).subscribe((r) => {
      if (!this.alert.fromResponse(r, 'shared.deletedSuccessfully')) return;
      if (this.selected?.id === c.id) this.selected = null;
      this.load();
    });
  }

  select(c: GoalCycle): void {
    this.selected = c;
    this.loadGoals();
  }

  loadGoals(): void {
    if (!this.selected) return;
    this.http.GET(PerformanceController.orgGoals, [{ key: 'cycleId', value: this.selected.id }]).subscribe((r) => (this.goals = listOf<Goal>(r)));
  }

  editGoal(g: Goal | null): void {
    const departments = Array.from(new Set(this.goals.map((x) => x.departmentCode).filter((x): x is string => !!x)));
    const data: GoalDialogData = { cycleId: this.selected!.id, level: g?.level ?? 'Company', goal: g, departments };
    this.dialog.open(GoalDialogComponent, { data, width: '720px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.loadGoals());
  }

  async removeGoal(g: Goal): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmDeleteGoal', { name: g.title }, 'actions.delete', true))) return;
    this.http.POST(PerformanceController.deleteGoal, g.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.loadGoals());
  }
}

@Component({
  selector: 'app-goal-cycle-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'perf.editCycle' : 'perf.newCycle') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.cycleName' | translate }}</mat-label>
        <input matInput [(ngModel)]="v.name" maxlength="150" required />
      </mat-form-field>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.startDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.startDate" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.endDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.endDate" [min]="v.startDate" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.planningDeadline' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.planningDeadline" [min]="v.startDate" [max]="v.endDate" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.midReviewDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.midReviewDate" [min]="v.startDate" [max]="v.endDate" />
        </mat-form-field>
      </div>
      <div class="grid-4">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.minGoals' | translate }}</mat-label>
          <input matInput type="number" min="1" max="20" [(ngModel)]="v.minGoals" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.maxGoals' | translate }}</mat-label>
          <input matInput type="number" min="1" max="20" [(ngModel)]="v.maxGoals" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" style="grid-column: span 2">
          <mat-label>{{ 'perf.ratingScale' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.ratingScale">
            <mat-option *ngFor="let n of [3, 4, 5, 7, 10]" [value]="n">1 – {{ n }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.description' | translate }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="v.description" maxlength="1000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class GoalCycleDialogComponent {
  v: any;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<GoalCycleDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: GoalCycle | null) {
    const y = new Date().getFullYear();
    const c = data;
    this.v = {
      name: c?.name ?? `${y}`,
      description: c?.description ?? '',
      startDate: c ? ymd(c.startDate) : `${y}-01-01`,
      endDate: c ? ymd(c.endDate) : `${y}-12-31`,
      planningDeadline: c ? ymd(c.planningDeadline) : `${y}-02-15`,
      midReviewDate: c ? ymd(c.midReviewDate) : `${y}-07-01`,
      minGoals: c?.minGoals ?? 3,
      maxGoals: c?.maxGoals ?? 8,
      ratingScale: c?.ratingScale ?? 5,
    };
  }

  save(): void {
    this.saving = true;
    const body = { ...this.v, id: this.data?.id ?? 0, minGoals: +this.v.minGoals, maxGoals: +this.v.maxGoals, planningDeadline: this.v.planningDeadline || null, midReviewDate: this.v.midReviewDate || null };
    this.http.POST(PerformanceController.saveGoalCycle, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}

/** /performance/setup/competencies — proficiency levels (1..5) of each competency (the 360 competencies). */
@Component({
  selector: 'app-competency-framework',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="note"><mat-icon>info</mat-icon>{{ 'perf.frameworkHint' | translate }}</div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let c of rows">
            <div class="c-top"><span class="c-title">{{ c.name }}</span><span class="muted-text small">{{ 'perf.jobsUsing' | translate: { n: c.jobsCount } }}</span></div>
            <div class="c-meta" *ngIf="c.description">{{ c.description }}</div>
            <div class="small" *ngFor="let l of c.levels"><b dir="ltr">{{ l.level }}</b> · {{ l.name }}</div>
            <div class="c-actions"><button mat-stroked-button (click)="edit(c)"><mat-icon>edit</mat-icon>{{ 'perf.editLevels' | translate }}</button></div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'perf.noFramework' | translate }} <a routerLink="/evaluation/admin/competencies">{{ 'perf.toCompetencies' | translate }}</a></div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class CompetencyFrameworkComponent implements OnInit {
  rows: Competency[] = [];
  loading = false;
  constructor(private http: HttpService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.competencies).subscribe((r) => {
      this.loading = false;
      this.rows = listOf<Competency>(r);
    });
  }
  edit(c: Competency): void {
    this.dialog.open(CompetencyLevelsDialogComponent, { data: c, width: '720px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

@Component({
  selector: 'app-competency-levels-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.name }}</h2>
    <mat-dialog-content class="rec-form">
      <table class="lines">
        <thead><tr><th>{{ 'perf.level' | translate }}</th><th>{{ 'perf.levelName' | translate }}</th><th>{{ 'perf.levelDescription' | translate }}</th></tr></thead>
        <tbody>
          <tr *ngFor="let l of levels">
            <td style="width: 50px" dir="ltr"><b>{{ l.level }}</b></td>
            <td style="width: 200px"><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput [(ngModel)]="l.name" maxlength="100" /></mat-form-field></td>
            <td><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><textarea matInput rows="2" [(ngModel)]="l.description" maxlength="1000"></textarea></mat-form-field></td>
          </tr>
        </tbody>
      </table>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class CompetencyLevelsDialogComponent {
  levels: CompetencyLevel[];
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<CompetencyLevelsDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: Competency) {
    this.levels = [1, 2, 3, 4, 5].map((n) => {
      const l = data.levels.find((x) => x.level === n);
      return { level: n, name: l?.name ?? '', description: l?.description ?? '' };
    });
  }
  save(): void {
    this.saving = true;
    const levels = this.levels.filter((l) => l.name.trim()).map((l) => ({ level: l.level, name: l.name.trim(), description: l.description?.trim() || null }));
    this.http.POST(PerformanceController.saveCompetencyLevels, { competencyId: this.data.id, levels }).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}

/** /performance/setup/job-profiles — the competencies each job position needs and at what level. */
@Component({
  selector: 'app-job-profiles',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <div class="note" style="margin: 0; flex: 1 1 380px"><mat-icon>info</mat-icon>{{ 'perf.jobProfilesHint' | translate }}</div>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'perf.searchJob' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <table class="lines" *ngIf="filtered.length; else none">
          <thead><tr><th>{{ 'perf.job' | translate }}</th><th>{{ 'perf.requiredCompetencies' | translate }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let j of filtered">
              <td><b>{{ j.title }}</b><small class="muted-text d-block">{{ j.code }}<ng-container *ngIf="j.departmentName"> · {{ j.departmentName }}</ng-container></small></td>
              <td class="small">
                <span *ngFor="let c of j.competencies; let last = last">{{ c.competencyName }} <b dir="ltr">({{ c.requiredLevel }})</b><ng-container *ngIf="!last"> · </ng-container></span>
                <span class="muted-text" *ngIf="!j.competencies.length">—</span>
              </td>
              <td class="act"><button mat-stroked-button (click)="edit(j)"><mat-icon>edit</mat-icon>{{ 'actions.edit' | translate }}</button></td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'perf.noJobs' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class JobProfilesComponent implements OnInit {
  rows: JobProfile[] = [];
  search = '';
  loading = false;
  constructor(private http: HttpService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  get filtered(): JobProfile[] {
    const s = this.search.trim().toLowerCase();
    return s ? this.rows.filter((j) => j.title.toLowerCase().includes(s) || (j.code ?? '').toLowerCase().includes(s)) : this.rows;
  }
  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.jobProfiles).subscribe((r) => {
      this.loading = false;
      this.rows = listOf<JobProfile>(r);
    });
  }
  edit(j: JobProfile): void {
    this.dialog.open(JobProfileDialogComponent, { data: j, width: '640px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

@Component({
  selector: 'app-job-profile-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content class="rec-form">
      <table class="lines">
        <thead><tr><th>{{ 'perf.competency' | translate }}</th><th>{{ 'perf.requiredLevel' | translate }}</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let r of rows; let i = index">
            <td>
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="r.competencyId">
                  <mat-option *ngFor="let c of competencies" [value]="c.id" [disabled]="used(c.id, r)">{{ c.name }}</mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td style="width: 170px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="r.requiredLevel">
                  <mat-option *ngFor="let l of levelsOf(r.competencyId)" [value]="l.level">{{ l.level }} · {{ l.name }}</mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td class="act"><button mat-icon-button type="button" (click)="rows.splice(i, 1)"><mat-icon>delete_outline</mat-icon></button></td>
          </tr>
        </tbody>
      </table>
      <button mat-stroked-button type="button" class="m-t-8" (click)="add()" [disabled]="rows.length >= competencies.length"><mat-icon>add</mat-icon>{{ 'perf.addCompetency' | translate }}</button>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class JobProfileDialogComponent implements OnInit {
  competencies: Competency[] = [];
  rows: { competencyId: number | null; requiredLevel: number }[];
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<JobProfileDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: JobProfile) {
    this.rows = data.competencies.map((c: JobCompetency) => ({ competencyId: c.competencyId, requiredLevel: c.requiredLevel }));
  }
  ngOnInit(): void {
    this.http.GET(PerformanceController.competencies).subscribe((r) => (this.competencies = listOf<Competency>(r).filter((c) => c.isActive || this.rows.some((x) => x.competencyId === c.id))));
  }
  used(id: number, row: any): boolean {
    return this.rows.some((r) => r !== row && r.competencyId === id);
  }
  levelsOf(id: number | null): CompetencyLevel[] {
    return this.competencies.find((c) => c.id === id)?.levels ?? [1, 2, 3, 4, 5].map((n) => ({ level: n, name: '' }));
  }
  add(): void {
    const free = this.competencies.find((c) => !this.rows.some((r) => r.competencyId === c.id));
    this.rows.push({ competencyId: free?.id ?? null, requiredLevel: 3 });
  }
  save(): void {
    this.saving = true;
    const competencies = this.rows.filter((r) => r.competencyId).map((r) => ({ competencyId: r.competencyId, requiredLevel: r.requiredLevel }));
    this.http.POST(PerformanceController.saveJobProfile, { jobPositionId: this.data.jobPositionId, competencies }).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}
