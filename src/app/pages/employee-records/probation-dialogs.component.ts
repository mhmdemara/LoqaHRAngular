import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ProbationController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { Criterion, Person, Probation, Recommendation, todayYmd, withDetails } from './records.utils';

/** Evaluate a probation: a 1-5 score per criterion, then a recommendation (sent for approval). */
@Component({
  selector: 'app-probation-evaluate-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'records.probation.evaluateTitle' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="worker">{{ data.probation.workerName }} <small class="muted-text">{{ data.probation.workerCode }}</small></div>
      <div class="muted-text m-b-12">
        <span dir="ltr">{{ data.probation.startDate | date: 'dd/MM/yyyy' }} → {{ data.probation.endDate | date: 'dd/MM/yyyy' }}</span>
        · {{ 'records.probation.totalDays' | translate: { n: data.probation.totalDays } }}
      </div>

      <div class="ess-note error" *ngIf="!criteria.length">{{ 'records.probation.noCriteria' | translate }}</div>
      <div class="criteria">
        <div class="crit" *ngFor="let c of criteria">
          <div class="crit-head">
            <div>
              <div class="worker">{{ c.name }}</div>
              <small class="muted-text" *ngIf="c.description">{{ c.description }}</small>
            </div>
            <small class="muted-text">{{ 'records.probation.weight' | translate }} {{ c.weight }}</small>
          </div>
          <div class="score-row">
            <button type="button" *ngFor="let n of [1, 2, 3, 4, 5]" class="score" [class.on]="scores[c.id] === n" (click)="scores[c.id] = n">{{ n }}</button>
            <span class="muted-text small">{{ scores[c.id] ? (('records.probation.scale.' + scores[c.id]) | translate) : '' }}</span>
          </div>
        </div>
      </div>
      <div class="overall" *ngIf="criteria.length">
        {{ 'records.probation.overall' | translate }}: <strong dir="ltr">{{ overall }}%</strong>
      </div>

      <div class="section-label">{{ 'records.probation.recommendation' | translate }}</div>
      <mat-radio-group [(ngModel)]="recommendation" class="reco">
        <mat-radio-button value="Confirm" color="primary">{{ 'records.reco.Confirm' | translate }}</mat-radio-button>
        <mat-radio-button value="Extend" color="primary" [disabled]="room <= 0">{{ 'records.reco.Extend' | translate }}</mat-radio-button>
        <mat-radio-button value="Terminate" color="warn">{{ 'records.reco.Terminate' | translate }}</mat-radio-button>
      </mat-radio-group>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="recommendation === 'Extend'" class="m-t-12">
        <mat-label>{{ 'records.probation.extendDays' | translate }}</mat-label>
        <input matInput type="number" min="1" [max]="room" [(ngModel)]="extendDays" />
        <mat-hint>{{ 'records.probation.extendRoom' | translate: { n: room } }}</mat-hint>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ (recommendation === 'Confirm' ? 'records.probation.commentOptional' : 'records.probation.commentRequired') | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="comment" maxlength="1000"></textarea>
      </mat-form-field>
      <div class="ess-note m-t-12">{{ 'records.probation.approvalNote' | translate }}</div>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving || !criteria.length">{{ 'records.probation.send' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ProbationEvaluateDialogComponent {
  readonly criteria = this.data.criteria.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  scores: Record<number, number> = {};
  recommendation: Recommendation = 'Confirm';
  extendDays: number | null = null;
  comment = '';
  saving = false;
  error = '';
  /** days the probation can still be extended by (maximum 180 in total) */
  readonly room = Math.max(0, 180 - this.data.probation.totalDays);

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<ProbationEvaluateDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { probation: Probation; criteria: Criterion[] }
  ) {
    this.extendDays = Math.min(90, this.room) || null;
  }

  get overall(): number {
    const w = this.criteria.reduce((a, c) => a + c.weight, 0) || 1;
    return Math.round((this.criteria.reduce((a, c) => a + c.weight * (this.scores[c.id] || 0), 0) * 200) / w) / 10;
  }

  save(): void {
    this.error = '';
    if (this.criteria.some((c) => !this.scores[c.id])) this.error = 'records.probation.scoreAll';
    else if (this.recommendation === 'Extend' && (!this.extendDays || this.extendDays < 1 || this.extendDays > this.room)) this.error = 'records.probation.extendInvalid';
    else if (this.recommendation !== 'Confirm' && !this.comment.trim()) this.error = 'records.probation.reasonRequired';
    if (this.error || this.saving) return;
    const body = {
      probationId: this.data.probation.id,
      recommendation: this.recommendation,
      extendDays: this.recommendation === 'Extend' ? +this.extendDays! : null,
      comment: this.comment.trim() || null,
      scores: this.criteria.map((c) => ({ criterionId: c.id, score: this.scores[c.id] })),
    };
    this.saving = true;
    this.http.POST(ProbationController.evaluate, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'records.probation.sent')) this.ref.close(true);
    });
  }
}

/** A probation with its evaluations (scores per criterion). */
@Component({
  selector: 'app-probation-details-dialog',
  template: `
    <h2 mat-dialog-title>{{ p.workerName }} <small class="muted-text">{{ p.workerCode }}</small></h2>
    <mat-dialog-content class="rec-form">
      <div class="facts">
        <div><span class="muted-text">{{ 'records.probation.period' | translate }}</span>
          <strong dir="ltr">{{ p.startDate | date: 'dd/MM/yyyy' }} → {{ p.endDate | date: 'dd/MM/yyyy' }}</strong></div>
        <div *ngIf="p.extensionDays"><span class="muted-text">{{ 'records.probation.extended' | translate }}</span>
          <strong>{{ 'records.probation.byDays' | translate: { n: p.extensionDays } }}</strong></div>
        <div><span class="muted-text">{{ 'records.status' | translate }}</span>
          <span class="st" [ngClass]="'s-p' + p.status">{{ ('records.pstatus.' + p.status) | translate }}</span></div>
        <div *ngIf="p.managerName"><span class="muted-text">{{ 'records.probation.manager' | translate }}</span><strong>{{ p.managerName }}</strong></div>
      </div>

      <div class="empty" *ngIf="!p.evaluations.length">{{ 'records.probation.noEvaluations' | translate }}</div>
      <div class="eval" *ngFor="let e of p.evaluations">
        <div class="eval-head">
          <div>
            <strong>{{ ('records.reco.' + e.recommendation) | translate }}</strong>
            <span *ngIf="e.extendDays"> ({{ 'records.probation.byDays' | translate: { n: e.extendDays } }})</span>
            <div class="muted-text small">{{ e.evaluatorName }} · <span dir="ltr">{{ e.createdAt | date: 'dd/MM/yyyy' }}</span></div>
          </div>
          <div class="eval-score">
            <span class="big" dir="ltr">{{ e.overallScore }}%</span>
            <span class="st" [ngClass]="'s-r' + e.status">{{ ('records.rstatus.' + e.status) | translate }}</span>
          </div>
        </div>
        <div class="bar-row" *ngFor="let s of e.scores">
          <span class="bar-label">{{ s.criterionName }}</span>
          <span class="bar"><span class="fill" [style.width.%]="s.score * 20"></span></span>
          <span class="bar-val" dir="ltr">{{ s.score }}/5</span>
        </div>
        <div class="comment" *ngIf="e.comment">{{ e.comment }}</div>
        <button mat-stroked-button color="warn" type="button" *ngIf="e.status === 'Pending'" (click)="cancel(e.id)" class="m-t-8">
          {{ 'records.probation.cancelEvaluation' | translate }}
        </button>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="changed">{{ 'actions.close' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ProbationDetailsDialogComponent {
  changed = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<ProbationDetailsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public p: Probation
  ) {}

  async cancel(id: number): Promise<void> {
    if (!(await this.alert.confirm('records.probation.confirmCancel'))) return;
    this.http.POST(ProbationController.cancelEvaluation, id).subscribe((r) => {
      if (this.alert.fromResponse(r)) this.ref.close(true);
    });
  }
}

/** HR: start a probation for an employee who has no contract recorded yet. */
@Component({
  selector: 'app-probation-start-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'records.probation.startTitle' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-employee-picker (picked)="person = $event"></app-employee-picker>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.contracts.start' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="startDate" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.contracts.probationDays' | translate }}</mat-label>
          <input matInput type="number" min="1" max="180" [(ngModel)]="days" />
        </mat-form-field>
      </div>
      <div class="ess-note m-t-12">{{ 'records.probation.startNote' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ProbationStartDialogComponent {
  person: Person | null = null;
  startDate = todayYmd();
  days = 90;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ProbationStartDialogComponent>) {}

  save(): void {
    if (!this.person) { this.alert.error('records.pickEmployee'); return; }
    this.saving = true;
    this.http.POST(ProbationController.start, { userId: this.person.id, startDate: this.startDate, days: +this.days }).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}
