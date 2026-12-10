import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DepartmentController } from 'src/base/APIs/OrganizationController';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { TalentController } from 'src/base/APIs/TalentController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { HttpService } from 'src/base/services/http.service';
import { GoalCycle, listOf, withDetails } from '../performance/performance.models';
import {
  GRID_ROWS, KeyTalent, LEVELS, REVIEW_FLOW, TalentEntry, TalentGrid, TalentLevel, TalentReview, TalentReviewStatus, boxOf, boxTone,
} from './talent.models';

const HR_ROLES = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/** /talent/reviews — talent reviews: HR runs them, managers rate their team. */
@Component({
  selector: 'app-talent-reviews',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="note"><mat-icon>info</mat-icon>{{ (isHr ? 'talent.reviewsHintHr' : 'talent.reviewsHintMgr') | translate }}</div>
        <div class="rec-toolbar">
          <span class="spacer"></span>
          <button mat-flat-button color="primary" *ngIf="isHr" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'talent.newReview' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="reviews.length; else none">
          <div class="card" *ngFor="let r of reviews">
            <div class="c-top">
              <a class="c-title" [routerLink]="r.status === 'Draft' ? null : ['/talent/reviews', r.id]">{{ r.name }}</a>
              <app-perf-status [s]="r.status" prefix="talent.status"></app-perf-status>
            </div>
            <div class="c-meta">
              {{ r.departmentCode || ('talent.allDepartments' | translate) }}
              <ng-container *ngIf="r.goalCycleName"> · {{ 'talent.goals' | translate }}: {{ r.goalCycleName }}</ng-container>
              <ng-container *ngIf="r.evalCycleName"> · 360: {{ r.evalCycleName }}</ng-container>
            </div>
            <div class="c-meta" *ngIf="r.description">{{ r.description }}</div>
            <ng-container *ngIf="r.status !== 'Draft'">
              <div class="c-meta" *ngIf="isHr">{{ 'talent.progressHr' | translate: { n: r.employees, m: r.managerDone, c: r.calibrated } }}</div>
              <div class="c-meta" *ngIf="!isHr">{{ 'talent.progressMgr' | translate: { n: r.myTeam, m: r.myTeamDone } }}</div>
              <app-perf-meter [value]="isHr ? pct(r.managerDone, r.employees) : pct(r.myTeamDone, r.myTeam)"></app-perf-meter>
            </ng-container>
            <div class="c-actions">
              <button mat-stroked-button *ngIf="r.status !== 'Draft'" [routerLink]="['/talent/reviews', r.id]"><mat-icon>grid_view</mat-icon>{{ 'talent.openGrid' | translate }}</button>
              <ng-container *ngIf="isHr">
                <button mat-button *ngIf="r.status === 'Draft'" (click)="edit(r)">{{ 'actions.edit' | translate }}</button>
                <button mat-flat-button color="primary" *ngIf="next(r.status) as n" (click)="move(r, n)">{{ ('talent.moveTo.' + n) | translate }}</button>
                <button mat-button color="warn" *ngIf="r.status !== 'Closed'" (click)="remove(r)">{{ 'actions.delete' | translate }}</button>
              </ng-container>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'talent.noReviews' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./talent.scss'],
})
export class TalentReviewsComponent implements OnInit {
  reviews: TalentReview[] = [];
  loading = false;
  isHr = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists(HR_ROLES);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(TalentController.reviews).subscribe((res) => {
      this.loading = false;
      this.reviews = listOf<TalentReview>(res);
    });
  }

  pct = (a: number, b: number) => (b ? (a * 100) / b : 0);
  next(s: TalentReviewStatus): TalentReviewStatus | null {
    const i = REVIEW_FLOW.indexOf(s);
    return i >= 0 && i < REVIEW_FLOW.length - 1 ? REVIEW_FLOW[i + 1] : null;
  }

  edit(r: TalentReview | null): void {
    this.dialog.open(ReviewDialogComponent, { width: '640px', data: r }).afterClosed().subscribe((ok) => ok && this.load());
  }

  move(r: TalentReview, to: TalentReviewStatus): void {
    this.alert.confirm('talent.confirmMove.' + to, { name: r.name }, 'talent.moveTo.' + to, to === 'Closed').then((yes: boolean) => {
      if (!yes) return;
      this.http.POST(TalentController.reviewStatus, { id: r.id, status: to }).subscribe((res) => {
        if (this.alert.fromResponse(res)) this.load();
      });
    });
  }

  remove(r: TalentReview): void {
    this.alert.confirm('talent.confirmDeleteReview', { name: r.name }, 'actions.delete', true).then((yes: boolean) => {
      if (!yes) return;
      this.http.POST(TalentController.deleteReview, r.id).subscribe((res) => {
        if (this.alert.fromResponse(res)) this.load();
      });
    });
  }
}

/** New / edit a draft talent review (HR). */
@Component({
  selector: 'app-talent-review-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'talent.editReview' : 'talent.newReview') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.reviewName' | translate }}</mat-label>
        <input matInput [(ngModel)]="m.name" maxlength="150" required />
      </mat-form-field>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.department' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.departmentCode">
            <mat-option [value]="null">{{ 'talent.allDepartments' | translate }}</mat-option>
            <mat-option *ngFor="let d of departments" [value]="d.code">{{ d.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <span></span>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.goalCycle' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.goalCycleId">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let c of goalCycles" [value]="c.id">{{ c.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.evalCycle' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.evalCycleId">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let c of evalCycles" [value]="c.id">{{ c.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.lowThreshold' | translate }}</mat-label>
          <input matInput type="number" min="0" max="100" [(ngModel)]="m.lowThreshold" dir="ltr" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.highThreshold' | translate }}</mat-label>
          <input matInput type="number" min="0" max="100" [(ngModel)]="m.highThreshold" dir="ltr" />
        </mat-form-field>
      </div>
      <div class="ess-note m-b-12">{{ 'talent.thresholdHint' | translate }}</div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.description' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="m.description" maxlength="1000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.name?.trim() || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./talent.scss'],
})
export class ReviewDialogComponent implements OnInit {
  m: any;
  departments: any[] = [];
  goalCycles: GoalCycle[] = [];
  evalCycles: any[] = [];
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ReviewDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TalentReview | null) {
    this.m = data
      ? { id: data.id, name: data.name, description: data.description, departmentCode: data.departmentCode ?? null, goalCycleId: data.goalCycleId ?? null,
          evalCycleId: data.evalCycleId ?? null, lowThreshold: data.lowThreshold, highThreshold: data.highThreshold }
      : { id: 0, name: '', departmentCode: null, goalCycleId: null, evalCycleId: null, lowThreshold: 60, highThreshold: 85 };
  }

  ngOnInit(): void {
    this.http.GET(DepartmentController.getall).subscribe((r) => (this.departments = listOf<any>(r).filter((d) => d.isActive !== false)));
    this.http.GET(PerformanceController.goalCycles).subscribe((r) => (this.goalCycles = listOf<GoalCycle>(r)));
    this.http.GET(Evaluation360Controller.getCycles).subscribe((r) => (this.evalCycles = listOf<any>(r)));
  }

  save(): void {
    this.saving = true;
    this.http.POST(TalentController.saveReview, this.m).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

/** /talent/reviews/:id — the 9-box grid and the ratings of the review. */
@Component({
  selector: 'app-talent-grid',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card" *ngIf="g">
      <mat-card-content>
        <div class="perf-head">
          <span class="who">{{ g.review.name }}</span>
          <app-perf-status [s]="g.review.status" prefix="talent.status"></app-perf-status>
          <span class="muted-text small">{{ g.review.departmentCode || ('talent.allDepartments' | translate) }}</span>
          <span class="spacer"></span>
          <button mat-button routerLink="/talent/reviews"><mat-icon>arrow_forward</mat-icon>{{ 'talent.allReviews' | translate }}</button>
        </div>
        <div class="callout" *ngIf="g.review.status === 'ManagerInput' && !g.isHr">{{ 'talent.managerHint' | translate }}</div>
        <div class="callout" *ngIf="g.isHr && (g.review.status === 'ManagerInput' || g.review.status === 'Calibration')">{{ 'talent.calibrateHint' | translate }}</div>

        <div class="nine m-t-12">
          <div class="axis-y">{{ 'talent.potAxis' | translate }}</div>
          <ng-container *ngFor="let row of rows">
            <button type="button" *ngFor="let b of row" class="box" [ngClass]="'bx-' + tone(b)" [class.on]="box === b" (click)="box = box === b ? null : b">
              <span class="b-top"><span class="b-name">{{ ('talent.box.' + b) | translate }}</span><span class="b-count">{{ g.boxCounts[b] || 0 }}</span></span>
              <span class="b-people">{{ namesIn(b) }}</span>
            </button>
          </ng-container>
          <div class="axis-x">{{ 'talent.perfAxis' | translate }}</div>
        </div>

        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'perf.searchEmployee' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
          <mat-checkbox [(ngModel)]="pendingOnly">{{ 'talent.pendingOnly' | translate }}</mat-checkbox>
          <span class="spacer"></span>
          <button mat-stroked-button *ngIf="box" (click)="box = null"><mat-icon>close</mat-icon>{{ ('talent.box.' + box) | translate }}</button>
        </div>
        <table class="lines" *ngIf="rowsShown.length; else none">
          <thead>
            <tr>
              <th>{{ 'records.employee' | translate }}</th>
              <th>{{ 'talent.score' | translate }}</th>
              <th>{{ 'talent.managerRating' | translate }}</th>
              <th>{{ 'talent.finalRating' | translate }}</th>
              <th>{{ 'talent.risk' | translate }}</th>
              <th>{{ 'talent.boxCol' | translate }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let e of rowsShown">
              <td><b>{{ e.employee.name }}</b> <small class="muted-text">{{ e.employee.code }}</small>
                <mat-icon class="tiny-ic" *ngIf="e.isKeyTalent" [title]="'talent.keyTalent' | translate">star</mat-icon>
                <small class="muted-text d-block">{{ e.employee.jobName }}<ng-container *ngIf="g.isHr && e.managerName"> · {{ e.managerName }}</ng-container></small></td>
              <td dir="ltr">{{ e.performanceScore ?? '—' }}<small class="muted-text d-block" *ngIf="e.suggestedPerformance">{{ ('talent.level.' + e.suggestedPerformance) | translate }}</small></td>
              <td class="small">
                <ng-container *ngIf="e.managerPerformance; else dash">{{ 'talent.perfShort' | translate }}: {{ ('talent.level.' + e.managerPerformance) | translate }}<br />
                  {{ 'talent.potShort' | translate }}: {{ ('talent.level.' + e.managerPotential) | translate }}</ng-container>
                <small class="muted-text d-block pre" *ngIf="e.managerNote">{{ e.managerNote }}</small>
              </td>
              <td class="small">
                <ng-container *ngIf="e.finalPerformance; else dash">{{ 'talent.perfShort' | translate }}: {{ ('talent.level.' + e.finalPerformance) | translate }}<br />
                  {{ 'talent.potShort' | translate }}: {{ ('talent.level.' + e.finalPotential) | translate }}</ng-container>
                <small class="muted-text d-block pre" *ngIf="e.calibrationNote">{{ e.calibrationNote }}</small>
              </td>
              <td class="small">
                <ng-container *ngIf="e.riskOfLoss || e.impactOfLoss; else dash">
                  {{ 'talent.riskShort' | translate }}: {{ e.riskOfLoss ? (('talent.level.' + e.riskOfLoss) | translate) : '—' }}<br />
                  {{ 'talent.impactShort' | translate }}: {{ e.impactOfLoss ? (('talent.level.' + e.impactOfLoss) | translate) : '—' }}
                </ng-container>
              </td>
              <td><span class="box-pill" [ngClass]="tone(e.box)" *ngIf="e.box; else dash" [title]="('talent.box.' + e.box) | translate">{{ e.box }}</span></td>
              <td class="act">
                <button mat-stroked-button *ngIf="e.canManagerEdit" (click)="rate(e, 'manager')">{{ (e.managerSubmittedAt ? 'actions.edit' : 'talent.rate') | translate }}</button>
                <button mat-stroked-button *ngIf="e.canCalibrate" (click)="rate(e, 'calibrate')">{{ 'talent.calibrate' | translate }}</button>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty">{{ 'talent.noEntries' | translate }}</div></ng-template>
        <ng-template #dash>—</ng-template>
      </mat-card-content>
    </mat-card>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
  `,
  styleUrls: ['./talent.scss'],
})
export class TalentGridComponent implements OnInit {
  g: TalentGrid | null = null;
  rows = GRID_ROWS;
  box: number | null = null;
  search = '';
  pendingOnly = false;
  loading = false;
  private id = 0;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.id = +(this.route.snapshot.paramMap.get('id') ?? 0);
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(TalentController.grid, [{ key: 'reviewId', value: this.id }]).subscribe((res) => {
      this.loading = false;
      if (res?.isSuccess) this.g = res.data;
      else {
        this.alert.fromResponse(res);
        this.router.navigate(['/talent/reviews']);
      }
    });
  }

  tone = boxTone;
  namesIn(b: number): string {
    const names = (this.g?.entries ?? []).filter((e) => e.box === b).map((e) => e.employee.name);
    return names.length > 6 ? names.slice(0, 6).join('، ') + ' …' : names.join('، ');
  }

  get rowsShown(): TalentEntry[] {
    const s = this.search.trim().toLowerCase();
    return (this.g?.entries ?? []).filter(
      (e) =>
        (!this.box || e.box === this.box) &&
        (!s || e.employee.name.toLowerCase().includes(s) || (e.employee.code ?? '').toLowerCase().includes(s)) &&
        (!this.pendingOnly || (this.g!.isHr ? !e.finalPerformance : !e.managerSubmittedAt)),
    );
  }

  rate(e: TalentEntry, mode: 'manager' | 'calibrate'): void {
    this.dialog.open(RatingDialogComponent, { width: '600px', data: { entry: e, mode } }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

/** Manager's proposal or HR calibration of one employee. */
@Component({
  selector: 'app-talent-rating-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.mode === 'manager' ? 'talent.rateTitle' : 'talent.calibrateTitle') | translate }} — {{ e.employee.name }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="callout">
        {{ 'talent.score' | translate }}: <b class="d-inline" dir="ltr">{{ e.performanceScore ?? '—' }}</b>
        <ng-container *ngIf="e.suggestedPerformance"> · {{ 'talent.suggested' | translate }}: {{ ('talent.level.' + e.suggestedPerformance) | translate }}</ng-container>
        <ng-container *ngIf="data.mode === 'calibrate' && e.managerPerformance">
          <br />{{ 'talent.managerRating' | translate }}: {{ ('talent.level.' + e.managerPerformance) | translate }} / {{ ('talent.level.' + e.managerPotential) | translate }}
          <ng-container *ngIf="e.managerNote"> — {{ e.managerNote }}</ng-container>
        </ng-container>
      </div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.performance' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.performance" required>
            <mat-option *ngFor="let l of levels" [value]="l">{{ ('talent.level.' + l) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.potential' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.potential" required>
            <mat-option *ngFor="let l of levels" [value]="l">{{ ('talent.level.' + l) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.riskOfLoss' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.riskOfLoss">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let l of levels" [value]="l">{{ ('talent.level.' + l) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.impactOfLoss' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.impactOfLoss">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let l of levels" [value]="l">{{ ('talent.level.' + l) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <div class="m-b-12" *ngIf="box">
        {{ 'talent.boxCol' | translate }}: <span class="box-pill" [ngClass]="tone(box)">{{ box }}</span> {{ ('talent.box.' + box) | translate }}
      </div>
      <mat-checkbox *ngIf="data.mode === 'calibrate'" [(ngModel)]="m.isKeyTalent" class="m-b-12 d-block">{{ 'talent.markKey' | translate }}</mat-checkbox>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ (data.mode === 'manager' ? 'talent.managerNote' : 'talent.calibrationNote') | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="m.note" maxlength="1000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.performance || !m.potential || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./talent.scss'],
})
export class RatingDialogComponent {
  e: TalentEntry;
  m: any;
  levels = LEVELS;
  saving = false;
  tone = boxTone;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<RatingDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { entry: TalentEntry; mode: 'manager' | 'calibrate' }) {
    const e = (this.e = data.entry);
    this.m = data.mode === 'manager'
      ? { entryId: e.id, performance: e.managerPerformance ?? e.suggestedPerformance ?? null, potential: e.managerPotential ?? null,
          riskOfLoss: e.riskOfLoss ?? null, impactOfLoss: e.impactOfLoss ?? null, note: e.managerNote ?? '' }
      : { entryId: e.id, performance: e.finalPerformance ?? e.managerPerformance ?? e.suggestedPerformance ?? null,
          potential: e.finalPotential ?? e.managerPotential ?? null, riskOfLoss: e.riskOfLoss ?? null, impactOfLoss: e.impactOfLoss ?? null,
          isKeyTalent: e.isKeyTalent, note: e.calibrationNote ?? '' };
  }

  get box(): number | null {
    return boxOf(this.m.performance as TalentLevel, this.m.potential as TalentLevel);
  }

  save(): void {
    this.saving = true;
    const url = this.data.mode === 'manager' ? TalentController.managerInput : TalentController.calibrate;
    this.http.POST(url, this.m).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

/** /talent/key-talent — high-potential / flagged employees from the latest closed reviews. */
@Component({
  selector: 'app-key-talent',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="note"><mat-icon>info</mat-icon>{{ 'talent.keyHint' | translate }}</div>
        <div class="tiles m-t-12">
          <div class="tile t-success"><span class="v">{{ rows.length }}</span><span class="l">{{ 'talent.keyCount' | translate }}</span></div>
          <div class="tile t-danger"><span class="v">{{ atRisk }}</span><span class="l">{{ 'talent.keyAtRisk' | translate }}</span></div>
          <div class="tile t-warning"><span class="v">{{ noSuccession }}</span><span class="l">{{ 'talent.keyNotSuccessor' | translate }}</span></div>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <table class="lines m-t-12" *ngIf="rows.length; else none">
          <thead>
            <tr>
              <th>{{ 'records.employee' | translate }}</th>
              <th>{{ 'talent.boxCol' | translate }}</th>
              <th>{{ 'talent.risk' | translate }}</th>
              <th>{{ 'talent.successorFor' | translate }}</th>
              <th>{{ 'talent.review' | translate }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let k of rows" [class.row-danger]="k.riskOfLoss === 'High'">
              <td><b>{{ k.employee.name }}</b> <small class="muted-text">{{ k.employee.code }}</small>
                <mat-icon class="tiny-ic" *ngIf="k.isKeyTalent">star</mat-icon>
                <small class="muted-text d-block">{{ k.employee.jobName }}</small>
                <small class="muted-text d-block pre" *ngIf="k.note">{{ k.note }}</small></td>
              <td><span class="box-pill" [ngClass]="tone(k.box)">{{ k.box }}</span> <small>{{ ('talent.box.' + k.box) | translate }}</small></td>
              <td class="small">{{ 'talent.riskShort' | translate }}: {{ k.riskOfLoss ? (('talent.level.' + k.riskOfLoss) | translate) : '—' }}<br />
                {{ 'talent.impactShort' | translate }}: {{ k.impactOfLoss ? (('talent.level.' + k.impactOfLoss) | translate) : '—' }}</td>
              <td class="small">{{ k.successorFor.length ? k.successorFor.join('، ') : '—' }}</td>
              <td class="small"><a [routerLink]="['/talent/reviews', k.reviewId]">{{ k.reviewName }}</a><small class="muted-text d-block">{{ k.reviewDate | date: 'yyyy-MM-dd' }}</small></td>
              <td class="act"><button mat-button [routerLink]="['/talent/employee-career']" [queryParams]="{ employee: k.employee.id }">{{ 'talent.careerOf' | translate }}</button></td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'talent.noKey' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./talent.scss'],
})
export class KeyTalentComponent implements OnInit {
  rows: KeyTalent[] = [];
  loading = false;
  tone = boxTone;

  constructor(private http: HttpService) {}

  ngOnInit(): void {
    this.loading = true;
    this.http.GET(TalentController.keyTalent).subscribe((res) => {
      this.loading = false;
      this.rows = listOf<KeyTalent>(res);
    });
  }

  get atRisk(): number {
    return this.rows.filter((k) => k.riskOfLoss === 'High').length;
  }
  get noSuccession(): number {
    return this.rows.filter((k) => !k.successorFor.length).length;
  }
}
