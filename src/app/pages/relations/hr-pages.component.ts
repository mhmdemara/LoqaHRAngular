import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DepartmentController } from 'src/base/APIs/OrganizationController';
import { EmployeeRelationsController as Api } from 'src/base/APIs/EmployeeRelationsController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfPerson, listOf, withDetails } from '../performance/performance.models';
import { PerfNoteDialogComponent } from '../performance/perf-shared.component';
import { saveBlob } from '../recruitment/shared/rec-files.component';
import { LetterDialogComponent, downloadErFile } from './er-shared.component';
import {
  CATEGORIES, COMPLAINT_STATUSES, ComplaintStatus, ErAppeal, ErComplaint, ErLetter, ErPenalty, ErPolicy, LETTER_TYPES, LetterTemplate, LetterType,
  PENALTY_TYPES, PLACEHOLDERS, PenaltyType, PolicyAckRow, Violation, needsValue,
} from './relations.models';

const HR_ROLES = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

// ============================================================================ penalties, appeals, payroll

/** /relations/penalties — HR: penalties, appeals and payroll deductions; managers: the team's active penalties. */
@Component({
  selector: 'app-er-penalties',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms" (selectedIndexChange)="tab = $event; load()">
          <mat-tab [label]="'er.penalties' | translate">
            <div class="rec-toolbar">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
                <mat-label>{{ 'perf.searchEmployee' | translate }}</mat-label>
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="search" (keyup.enter)="load()" />
              </mat-form-field>
              <mat-checkbox *ngIf="isHr" [(ngModel)]="activeOnly" (change)="load()">{{ 'er.activeOnly' | translate }}</mat-checkbox>
            </div>
            <div class="note" *ngIf="!isHr"><mat-icon>info</mat-icon>{{ 'er.teamPenaltiesHint' | translate }}</div>
            <table class="lines" *ngIf="penalties.length; else none">
              <thead><tr><th>{{ 'er.penaltyNo' | translate }}</th><th>{{ 'records.employee' | translate }}</th><th>{{ 'er.violation' | translate }}</th>
                <th>{{ 'er.penalty' | translate }}</th><th>{{ 'er.effective' | translate }}</th><th *ngIf="isHr">{{ 'er.deduction' | translate }}</th>
                <th>{{ 'records.status' | translate }}</th><th *ngIf="isHr"></th></tr></thead>
              <tbody>
                <tr *ngFor="let p of penalties" [style.opacity]="p.isExpired || p.status === 'Cancelled' ? 0.6 : 1">
                  <td class="nowrap">{{ p.penaltyNumber }}<small class="muted-text d-block"><a [routerLink]="['/relations/cases', p.caseId]" *ngIf="isHr">{{ p.caseNumber }}</a></small></td>
                  <td><b>{{ p.employee.name }}</b> <small class="muted-text">{{ p.employee.code }}</small></td>
                  <td class="small">{{ p.violationName }}<small class="muted-text d-block">{{ 'er.occurrence' | translate: { n: p.occurrence } }}</small></td>
                  <td class="small"><app-er-penalty [type]="p.penaltyType" [value]="p.value"></app-er-penalty></td>
                  <td class="nowrap">{{ p.effectiveDate | date: 'yyyy-MM-dd' }}<small class="muted-text d-block">{{ 'er.until' | translate }} {{ p.expiresOn | date: 'yyyy-MM-dd' }}</small></td>
                  <td *ngIf="isHr" dir="ltr">{{ p.deductionAmount ? (p.deductionAmount | number: '1.2-2') : '—' }}
                    <small class="muted-text d-block" *ngIf="p.deductionAmount">{{ ('er.payroll.' + p.payrollStatus) | translate }}</small></td>
                  <td><app-er-status [s]="p.status" prefix="er.penaltyStatus"></app-er-status>
                    <small class="muted-text d-block" *ngIf="p.isExpired">{{ 'er.expired' | translate }}</small></td>
                  <td class="act" *ngIf="isHr"><button mat-button color="warn" *ngIf="p.status !== 'Cancelled'" (click)="cancel(p)">{{ 'er.cancelPenalty' | translate }}</button></td>
                </tr>
              </tbody>
            </table>
            <ng-template #none><div class="empty">{{ 'er.noPenalties' | translate }}</div></ng-template>
          </mat-tab>
          <mat-tab [label]="'er.appeals' | translate" *ngIf="isHr">
            <table class="lines m-t-12" *ngIf="appeals.length; else noAppeals">
              <thead><tr><th>{{ 'records.employee' | translate }}</th><th>{{ 'er.penalty' | translate }}</th><th>{{ 'er.appealReason' | translate }}</th>
                <th>{{ 'records.status' | translate }}</th><th></th></tr></thead>
              <tbody>
                <tr *ngFor="let a of appeals">
                  <td><b>{{ a.employee.name }}</b> <small class="muted-text">{{ a.submittedAt | date: 'yyyy-MM-dd' }}</small></td>
                  <td class="small">{{ a.penaltyNumber }} · <app-er-penalty [type]="a.penaltyType" [value]="a.value"></app-er-penalty>
                    <small class="muted-text d-block">{{ a.violationName }}</small>
                    <small class="muted-text d-block" *ngIf="a.oldPenaltyType">{{ 'er.was' | translate }}: <app-er-penalty [type]="a.oldPenaltyType" [value]="a.oldValue"></app-er-penalty></small></td>
                  <td class="small pre">{{ a.reason }}<small class="muted-text d-block" *ngIf="a.decisionNote">{{ a.decisionNote }}</small></td>
                  <td><app-er-status [s]="a.status" prefix="er.appealStatus"></app-er-status></td>
                  <td class="act"><button mat-flat-button color="primary" *ngIf="a.status === 'Submitted'" (click)="decideAppeal(a)">{{ 'er.decideAppeal' | translate }}</button></td>
                </tr>
              </tbody>
            </table>
            <ng-template #noAppeals><div class="empty">{{ 'er.noAppeals' | translate }}</div></ng-template>
          </mat-tab>
          <mat-tab [label]="'er.payrollTab' | translate" *ngIf="isHr">
            <div class="note m-t-12"><mat-icon>info</mat-icon>{{ 'er.payrollHint' | translate }}</div>
            <div class="rec-toolbar">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
                <mat-label>{{ 'er.period' | translate }}</mat-label>
                <input matInput type="month" [(ngModel)]="period" (change)="load()" dir="ltr" />
              </mat-form-field>
              <span class="spacer"></span>
              <button mat-stroked-button (click)="exportPayroll()"><mat-icon>download</mat-icon>{{ 'er.exportExcel' | translate }}</button>
              <button mat-flat-button color="primary" [disabled]="!selectedIds.length" (click)="markSent()">{{ 'er.markSent' | translate: { n: selectedIds.length } }}</button>
            </div>
            <table class="lines" *ngIf="payroll.length; else noPayroll">
              <thead><tr><th></th><th>{{ 'records.employee' | translate }}</th><th>{{ 'er.period' | translate }}</th><th>{{ 'er.penalty' | translate }}</th>
                <th>{{ 'er.deduction' | translate }}</th><th>{{ 'records.status' | translate }}</th></tr></thead>
              <tbody>
                <tr *ngFor="let r of payroll">
                  <td><mat-checkbox *ngIf="r.ready" [(ngModel)]="selected[r.penalty.id]"></mat-checkbox></td>
                  <td><b>{{ r.penalty.employee.name }}</b> <small class="muted-text">{{ r.penalty.employee.code }}</small></td>
                  <td dir="ltr">{{ r.penalty.payrollPeriod }}</td>
                  <td class="small">{{ r.penalty.penaltyNumber }} · <app-er-penalty [type]="r.penalty.penaltyType" [value]="r.penalty.value"></app-er-penalty></td>
                  <td dir="ltr"><b>{{ r.penalty.deductionAmount | number: '1.2-2' }}</b></td>
                  <td><span class="pst" [ngClass]="r.penalty.payrollStatus === 'Sent' ? 'ok' : r.ready ? 'info' : 'warn'">
                    {{ (r.penalty.payrollStatus === 'Sent' ? 'er.payroll.Sent' : r.ready ? 'er.ready' : 'er.waitingAppeal') | translate }}</span></td>
                </tr>
              </tbody>
            </table>
            <ng-template #noPayroll><div class="empty">{{ 'er.noPayroll' | translate }}</div></ng-template>
          </mat-tab>
        </mat-tab-group>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./relations.scss'],
})
export class PenaltiesComponent implements OnInit {
  tab = 0;
  isHr = false;
  search = '';
  activeOnly = true;
  penalties: ErPenalty[] = [];
  appeals: ErAppeal[] = [];
  payroll: { penalty: ErPenalty; ready: boolean }[] = [];
  period = '';
  selected: Record<number, boolean> = {};

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists(HR_ROLES);
  }

  ngOnInit(): void {
    this.load();
  }

  get selectedIds(): number[] {
    return Object.entries(this.selected).filter(([, v]) => v).map(([k]) => +k);
  }

  load(): void {
    if (this.tab === 0) {
      const p: any[] = [{ key: 'activeOnly', value: this.activeOnly }];
      if (this.search.trim()) p.push({ key: 'search', value: this.search.trim() });
      this.http.GET(Api.penalties, p).subscribe((r) => (this.penalties = listOf<ErPenalty>(r)));
    } else if (this.tab === 1) {
      this.http.GET(Api.appeals).subscribe((r) => (this.appeals = listOf<ErAppeal>(r)));
    } else {
      this.selected = {};
      this.http.GET(Api.payroll, this.period ? [{ key: 'period', value: this.period }] : []).subscribe((r) => (this.payroll = listOf(r)));
    }
  }

  cancel(p: ErPenalty): void {
    this.dialog
      .open(PerfNoteDialogComponent, { width: '520px', data: { title: 'er.cancelPenalty', label: 'er.reason', required: true, confirm: 'er.cancelPenalty', danger: true } })
      .afterClosed()
      .subscribe((reason) => {
        if (!reason) return;
        this.http.POST(Api.cancelPenalty, { penaltyId: p.id, reason }).subscribe((res) => this.alert.fromResponse(res) && this.load());
      });
  }

  decideAppeal(a: ErAppeal): void {
    this.dialog.open(AppealDecisionDialogComponent, { width: '600px', data: a }).afterClosed().subscribe((ok) => ok && this.load());
  }

  exportPayroll(): void {
    this.http.GETFile(Api.payrollExcel, this.period ? [{ key: 'period', value: this.period }] : []).subscribe({
      next: (b) => saveBlob(b, `deductions-${this.period || 'all'}.xlsx`),
      error: () => this.alert.error('records.fileNotAvailable'),
    });
  }

  markSent(): void {
    this.http.POST(Api.markPayrollSent, { penaltyIds: this.selectedIds }).subscribe((res) => {
      if (res?.isSuccess) this.alert.success('er.markedSent', { n: res.data?.sent ?? 0 });
      else this.alert.fromResponse(res);
      this.load();
    });
  }
}

@Component({
  selector: 'app-er-appeal-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'er.decideAppeal' | translate }} — {{ data.employee.name }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="callout"><b>{{ data.penaltyNumber }} · <app-er-penalty [type]="data.penaltyType" [value]="data.value"></app-er-penalty></b>{{ data.reason }}</div>
      <mat-radio-group [(ngModel)]="m.decision" class="d-block m-b-12">
        <mat-radio-button value="Upheld">{{ 'er.appealStatus.Upheld' | translate }}</mat-radio-button>
        <mat-radio-button value="Modified" class="m-l-12">{{ 'er.appealStatus.Modified' | translate }}</mat-radio-button>
        <mat-radio-button value="Accepted" class="m-l-12">{{ 'er.appealStatus.Accepted' | translate }}</mat-radio-button>
      </mat-radio-group>
      <div class="grid-2" *ngIf="m.decision === 'Modified'">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.newPenalty' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.penaltyType">
            <mat-option *ngFor="let t of types" [value]="t">{{ ('er.penaltyType.' + t) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="needs(m.penaltyType)">
          <mat-label>{{ (m.penaltyType === 'WagePercent' ? 'er.percent' : 'er.days') | translate }}</mat-label>
          <input matInput type="number" min="0" step="0.5" [(ngModel)]="m.value" dir="ltr" />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.decisionNote' | translate }}</mat-label>
        <textarea matInput rows="4" [(ngModel)]="m.note" maxlength="3000" required></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.note.trim() || (m.decision === 'Modified' && !m.penaltyType) || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class AppealDecisionDialogComponent {
  m: any;
  types = PENALTY_TYPES;
  needs = needsValue;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<AppealDecisionDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: ErAppeal) {
    this.m = { appealId: data.id, decision: 'Upheld', penaltyType: null, value: null, note: '' };
  }

  save(): void {
    this.saving = true;
    this.http.POST(Api.decideAppeal, { ...this.m, value: needsValue(this.m.penaltyType) ? +this.m.value : 0 }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

// ============================================================================ complaints

/** /relations/complaints — HR handles the complaints (anonymous ones hide the sender). */
@Component({
  selector: 'app-er-complaints',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'er.searchComplaint' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" (keyup.enter)="load()" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'records.status' | translate }}</mat-label>
            <mat-select [(ngModel)]="status" (selectionChange)="load()">
              <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ ('er.complaintStatus.' + s) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let c of rows">
            <div class="c-top"><span class="c-title">{{ c.subject }}</span><app-er-status [s]="c.status" prefix="er.complaintStatus"></app-er-status></div>
            <div class="c-meta">{{ c.complaintNumber }} · {{ ('er.complaintCategory.' + c.category) | translate }} · {{ c.submittedAt | date: 'yyyy-MM-dd' }}</div>
            <div class="c-meta">{{ 'er.from' | translate }}: <b>{{ c.isAnonymous ? ('er.anonymous' | translate) : c.employee?.name }}</b>
              <ng-container *ngIf="c.againstName"> · {{ 'er.against' | translate }}: {{ c.againstName }}</ng-container></div>
            <div class="small pre">{{ c.details }}</div>
            <div class="c-meta" *ngIf="c.response"><b>{{ 'er.response' | translate }}:</b> {{ c.response }}</div>
            <div class="c-meta" *ngIf="c.caseNumber"><a [routerLink]="['/relations/cases', c.caseId]">{{ c.caseNumber }}</a></div>
            <div class="c-actions" *ngIf="c.status === 'Submitted' || c.status === 'InReview'">
              <button mat-stroked-button (click)="handle(c)">{{ 'er.handle' | translate }}</button>
              <button mat-button (click)="escalate(c)"><mat-icon>gavel</mat-icon>{{ 'er.escalate' | translate }}</button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty">{{ 'er.noComplaints' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./relations.scss'],
})
export class ComplaintsComponent implements OnInit {
  rows: ErComplaint[] = [];
  statuses = COMPLAINT_STATUSES;
  status: ComplaintStatus | '' = '';
  search = '';

  constructor(private http: HttpService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const p = [];
    if (this.status) p.push({ key: 'status', value: this.status });
    if (this.search.trim()) p.push({ key: 'search', value: this.search.trim() });
    this.http.GET(Api.complaints, p).subscribe((r) => (this.rows = listOf<ErComplaint>(r)));
  }

  handle(c: ErComplaint): void {
    this.dialog.open(HandleComplaintDialogComponent, { width: '600px', data: c }).afterClosed().subscribe((ok) => ok && this.load());
  }

  escalate(c: ErComplaint): void {
    this.dialog.open(EscalateDialogComponent, { width: '560px', data: c }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

@Component({
  selector: 'app-er-handle-complaint',
  template: `
    <h2 mat-dialog-title>{{ data.complaintNumber }} · {{ data.subject }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="callout pre">{{ data.details }}</div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'records.status' | translate }}</mat-label>
        <mat-select [(ngModel)]="m.status">
          <mat-option *ngFor="let s of ['InReview', 'Resolved', 'Rejected']" [value]="s">{{ ('er.complaintStatus.' + s) | translate }}</mat-option>
        </mat-select>
      </mat-form-field>
      <div class="muted-text small m-b-12" *ngIf="data.assignedName">{{ 'er.assigned' | translate }}: {{ data.assignedName }}</div>
      <app-perf-person-picker label="er.assignTo" (picked)="m.assignedTo = $event?.id ?? null"></app-perf-person-picker>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'er.responseToEmployee' | translate }}</mat-label>
        <textarea matInput rows="4" [(ngModel)]="m.response" maxlength="3000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="(m.status !== 'InReview' && !m.response?.trim()) || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class HandleComplaintDialogComponent {
  m: any;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<HandleComplaintDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: ErComplaint) {
    this.m = { id: data.id, status: data.status === 'Submitted' ? 'InReview' : data.status, assignedTo: null, response: data.response ?? '' };
  }
  save(): void {
    this.saving = true;
    this.http.POST(Api.handleComplaint, this.m).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

@Component({
  selector: 'app-er-escalate',
  template: `
    <h2 mat-dialog-title>{{ 'er.escalate' | translate }} — {{ data.complaintNumber }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="ess-note m-b-12">{{ 'er.escalateHint' | translate }}</div>
      <div class="muted-text small m-b-12" *ngIf="data.againstName">{{ 'er.against' | translate }}: <b>{{ data.againstName }}</b></div>
      <app-perf-person-picker label="er.caseEmployee" (picked)="person = $event"></app-perf-person-picker>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'er.violationOptional' | translate }}</mat-label>
        <mat-select [(ngModel)]="violationId">
          <mat-option [value]="null">—</mat-option>
          <mat-option *ngFor="let v of violations" [value]="v.id">{{ v.code }} · {{ v.name }}</mat-option>
        </mat-select>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="(!person && !data.againstUserId) || saving" (click)="save()">{{ 'er.openCase' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class EscalateDialogComponent implements OnInit {
  person: PerfPerson | null = null;
  violationId: number | null = null;
  violations: Violation[] = [];
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<EscalateDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: ErComplaint) {}
  ngOnInit(): void {
    this.http.GET(Api.violations).subscribe((r) => (this.violations = listOf<Violation>(r)));
  }
  save(): void {
    this.saving = true;
    this.http.POST(Api.escalateComplaint, { id: this.data.id, userId: this.person?.id ?? 0, violationId: this.violationId }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'er.caseOpened')) this.ref.close(true);
    });
  }
}

// ============================================================================ policies

/** /relations/policies — policies to acknowledge (versions, targets, acknowledgements, reminders). */
@Component({
  selector: 'app-er-policies',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <span class="muted-text small">{{ 'er.policiesHint' | translate }}</span>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'er.newPolicy' | translate }}</button>
        </div>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let p of rows">
            <div class="c-top"><span class="c-title">{{ p.title }}</span><app-er-status [s]="p.status" prefix="er.policyStatus"></app-er-status></div>
            <div class="c-meta">{{ p.category || '—' }} · {{ 'er.version' | translate: { n: p.version } }}<ng-container *ngIf="p.publishedAt"> · {{ p.publishedAt | date: 'yyyy-MM-dd' }}</ng-container></div>
            <div class="c-meta">{{ p.departmentCodes.length ? p.departmentCodes.join('، ') : ('er.everyone' | translate) }}
              · {{ (p.requiresSignature ? 'er.ackSigned' : p.requiresAcknowledgement ? 'er.ackSimple' : 'er.ackNone') | translate }}</div>
            <ng-container *ngIf="p.status !== 'Draft' && p.requiresAcknowledgement">
              <div class="c-meta">{{ 'er.acknowledged' | translate: { a: p.acknowledged, t: p.targeted } }}</div>
              <app-perf-meter [value]="p.targeted ? (p.acknowledged * 100) / p.targeted : 0"></app-perf-meter>
            </ng-container>
            <div class="c-meta" *ngIf="p.fileName"><a href="javascript:void(0)" (click)="download(p)"><mat-icon class="tiny-ic">attach_file</mat-icon>{{ p.fileName }}</a></div>
            <div class="c-actions">
              <button mat-button *ngIf="p.status !== 'Archived'" (click)="edit(p)">{{ 'actions.edit' | translate }}</button>
              <input type="file" #f hidden accept=".pdf,.doc,.docx" (change)="upload(p, f)" />
              <button mat-button *ngIf="p.status !== 'Archived'" (click)="f.click()"><mat-icon>attach_file</mat-icon>{{ 'er.attachPdf' | translate }}</button>
              <button mat-flat-button color="primary" *ngIf="p.status === 'Draft'" (click)="publish(p)">{{ (p.version ? 'er.publishNew' : 'er.publish') | translate }}</button>
              <button mat-stroked-button *ngIf="p.status === 'Published' && p.requiresAcknowledgement" (click)="acks(p)">{{ 'er.whoAcknowledged' | translate }}</button>
              <button mat-button *ngIf="p.status === 'Published'" (click)="archive(p)">{{ 'er.archive' | translate }}</button>
              <button mat-button color="warn" *ngIf="!p.version" (click)="remove(p)">{{ 'actions.delete' | translate }}</button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty">{{ 'er.noPolicies' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./relations.scss'],
})
export class PoliciesComponent implements OnInit {
  rows: ErPolicy[] = [];
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.http.GET(Api.policies).subscribe((r) => (this.rows = listOf<ErPolicy>(r)));
  }
  edit(p: ErPolicy | null): void {
    this.dialog.open(PolicyDialogComponent, { width: '760px', data: p }).afterClosed().subscribe((ok) => ok && this.load());
  }
  async publish(p: ErPolicy): Promise<void> {
    if (!(await this.alert.confirm('er.confirmPublish', { name: p.title }, 'er.publish'))) return;
    this.http.POST(Api.publishPolicy, p.id).subscribe((res) => this.alert.fromResponse(res, 'er.published') && this.load());
  }
  async archive(p: ErPolicy): Promise<void> {
    if (!(await this.alert.confirm('er.confirmArchive', { name: p.title }, 'er.archive', true))) return;
    this.http.POST(Api.archivePolicy, p.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }
  async remove(p: ErPolicy): Promise<void> {
    if (!(await this.alert.confirm('er.confirmDeletePolicy', { name: p.title }, 'actions.delete', true))) return;
    this.http.POST(Api.deletePolicy, p.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }
  upload(p: ErPolicy, input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('id', String(p.id));
    fd.append('file', file, file.name);
    this.http.POST(Api.uploadPolicyFile, fd, [], true).subscribe((res) => this.alert.fromResponse(res, 'er.fileAttached') && this.load());
  }
  download(p: ErPolicy): void {
    downloadErFile(this.http, this.alert, p.fileId!, p.fileName!);
  }
  acks(p: ErPolicy): void {
    this.dialog.open(PolicyAcksDialogComponent, { width: '720px', data: p });
  }
}

@Component({
  selector: 'app-er-policy-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'er.editPolicy' : 'er.newPolicy') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="callout warn" *ngIf="data?.status === 'Published'">{{ 'er.newVersionHint' | translate }}</div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.policyTitle' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.title" maxlength="200" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.policyCategory' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.category" maxlength="100" />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.policyText' | translate }}</mat-label>
        <textarea matInput rows="12" [(ngModel)]="m.content" required></textarea>
      </mat-form-field>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.departments' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.departmentCodes" multiple>
            <mat-option *ngFor="let d of departments" [value]="d.code">{{ d.name }}</mat-option>
          </mat-select>
          <mat-hint>{{ 'er.departmentsHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.dueDays' | translate }}</mat-label>
          <input matInput type="number" min="1" max="90" [(ngModel)]="m.dueDays" dir="ltr" />
        </mat-form-field>
      </div>
      <mat-checkbox [(ngModel)]="m.requiresAcknowledgement" class="d-block m-t-12">{{ 'er.requiresAck' | translate }}</mat-checkbox>
      <mat-checkbox [(ngModel)]="m.requiresSignature" [disabled]="!m.requiresAcknowledgement" class="d-block">{{ 'er.requiresSignature' | translate }}</mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.title?.trim() || !m.content?.trim() || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class PolicyDialogComponent implements OnInit {
  m: any;
  departments: any[] = [];
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<PolicyDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: ErPolicy | null) {
    this.m = data
      ? { id: data.id, title: data.title, category: data.category, content: data.content, requiresAcknowledgement: data.requiresAcknowledgement,
          requiresSignature: data.requiresSignature, departmentCodes: [...data.departmentCodes], dueDays: data.dueDays }
      : { id: 0, title: '', category: '', content: '', requiresAcknowledgement: true, requiresSignature: false, departmentCodes: [], dueDays: 7 };
  }
  ngOnInit(): void {
    this.http.GET(DepartmentController.getall).subscribe((r) => (this.departments = listOf<any>(r).filter((d) => d.isActive !== false)));
  }
  save(): void {
    this.saving = true;
    this.http.POST(Api.savePolicy, { ...this.m, dueDays: +this.m.dueDays }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

@Component({
  selector: 'app-er-policy-acks',
  template: `
    <h2 mat-dialog-title>{{ data.title }} · {{ 'er.version' | translate: { n: data.version } }}</h2>
    <mat-dialog-content>
      <div class="rec-toolbar">
        <mat-checkbox [(ngModel)]="pendingOnly" (change)="load()">{{ 'er.pendingOnly' | translate }}</mat-checkbox>
        <span class="spacer"></span>
        <button mat-stroked-button (click)="remind()"><mat-icon>notifications</mat-icon>{{ 'er.remindNow' | translate }}</button>
      </div>
      <table class="lines" *ngIf="rows.length; else none">
        <thead><tr><th>{{ 'records.employee' | translate }}</th><th>{{ 'er.acknowledgedOn' | translate }}</th><th>{{ 'er.lastReminder' | translate }}</th></tr></thead>
        <tbody>
          <tr *ngFor="let r of rows">
            <td><b>{{ r.employee.name }}</b> <small class="muted-text">{{ r.employee.code }}</small></td>
            <td>{{ r.acknowledgedAt ? (r.acknowledgedAt | date: 'yyyy-MM-dd HH:mm') : '—' }}<mat-icon class="tiny-ic" *ngIf="r.signed">draw</mat-icon></td>
            <td class="small">{{ r.remindedAt ? (r.remindedAt | date: 'yyyy-MM-dd') : '—' }}</td>
          </tr>
        </tbody>
      </table>
      <ng-template #none><div class="empty">{{ 'er.allAcknowledged' | translate }}</div></ng-template>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button></mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class PolicyAcksDialogComponent implements OnInit {
  rows: PolicyAckRow[] = [];
  pendingOnly = true;
  constructor(private http: HttpService, private alert: AlertService, @Inject(MAT_DIALOG_DATA) public data: ErPolicy) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.http.GET(Api.policyAcks, [{ key: 'policyId', value: this.data.id }, { key: 'pendingOnly', value: this.pendingOnly }])
      .subscribe((r) => (this.rows = listOf<PolicyAckRow>(r)));
  }
  remind(): void {
    this.http.POST(Api.remindPolicy, this.data.id).subscribe((res) => {
      if (res?.isSuccess) this.alert.success('er.reminded', { n: res.data ?? 0 });
      else this.alert.fromResponse(res);
      this.load();
    });
  }
}

// ============================================================================ letters

/** /relations/letters — issued letters, their signature state; HR issues and records refusals. */
@Component({
  selector: 'app-er-letters',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'er.searchLetter' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" (keyup.enter)="load()" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'er.letterTypeLabel' | translate }}</mat-label>
            <mat-select [(ngModel)]="type" (selectionChange)="load()">
              <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let t of types" [value]="t">{{ ('er.letterType.' + t) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-checkbox [(ngModel)]="unsignedOnly" (change)="load()">{{ 'er.unsignedOnly' | translate }}</mat-checkbox>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="issue()"><mat-icon>mail</mat-icon>{{ 'er.issueLetter' | translate }}</button>
        </div>
        <table class="lines" *ngIf="rows.length; else none">
          <thead><tr><th>{{ 'er.letterNo' | translate }}</th><th>{{ 'records.employee' | translate }}</th><th>{{ 'er.subject' | translate }}</th>
            <th>{{ 'er.issuedOn' | translate }}</th><th>{{ 'records.status' | translate }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let l of rows">
              <td class="nowrap"><a href="javascript:void(0)" (click)="view(l)">{{ l.letterNumber }}</a></td>
              <td><b>{{ l.employee.name }}</b> <small class="muted-text">{{ l.employee.code }}</small></td>
              <td class="small">{{ l.subject }}<small class="muted-text d-block">{{ ('er.letterType.' + l.type) | translate }}
                <ng-container *ngIf="l.caseNumber"> · <a [routerLink]="['/relations/cases', l.caseId]">{{ l.caseNumber }}</a></ng-container></small></td>
              <td class="nowrap">{{ l.issuedAt | date: 'yyyy-MM-dd' }}<small class="muted-text d-block">{{ l.issuedByName }}</small></td>
              <td><span class="pst" [ngClass]="l.signedAt ? 'ok' : l.refusedAt ? 'bad' : l.requiresSignature ? 'warn' : ''">{{ state(l) | translate }}</span>
                <small class="muted-text d-block" *ngIf="l.readAt && !l.signedAt">{{ 'er.readOn' | translate: { d: (l.readAt | date: 'yyyy-MM-dd') } }}</small></td>
              <td class="act"><button mat-button *ngIf="l.requiresSignature && !l.signedAt && !l.refusedAt" (click)="refusal(l)">{{ 'er.recordRefusal' | translate }}</button></td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty">{{ 'er.noLetters' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./relations.scss'],
})
export class LettersComponent implements OnInit {
  rows: ErLetter[] = [];
  types = LETTER_TYPES;
  type: LetterType | '' = '';
  unsignedOnly = false;
  search = '';
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    const p: any[] = [{ key: 'unsignedOnly', value: this.unsignedOnly }];
    if (this.type) p.push({ key: 'type', value: this.type });
    if (this.search.trim()) p.push({ key: 'search', value: this.search.trim() });
    this.http.GET(Api.letters, p).subscribe((r) => (this.rows = listOf<ErLetter>(r)));
  }
  state(l: ErLetter): string {
    return l.signedAt ? 'er.letterState.signed' : l.refusedAt ? 'er.letterState.refused' : l.requiresSignature ? 'er.letterState.toSign' : 'er.letterState.issued';
  }
  view(l: ErLetter): void {
    this.dialog.open(LetterDialogComponent, { width: '720px', data: { letter: l, mine: false } });
  }
  issue(): void {
    this.dialog.open(IssueLetterDialogComponent, { width: '760px', data: {} }).afterClosed().subscribe((ok) => ok && this.load());
  }
  refusal(l: ErLetter): void {
    this.dialog
      .open(PerfNoteDialogComponent, { width: '520px', data: { title: 'er.recordRefusal', label: 'er.refusalNote', hint: 'er.refusalHint', required: true } })
      .afterClosed()
      .subscribe((note) => {
        if (!note) return;
        this.http.POST(Api.refusal, { letterId: l.id, note }).subscribe((res) => this.alert.fromResponse(res) && this.load());
      });
  }
}

/** Issue a letter: template filled for the employee (and the case), editable before issuing. */
@Component({
  selector: 'app-er-issue-letter',
  template: `
    <h2 mat-dialog-title>{{ 'er.issueLetter' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="m-b-12" *ngIf="data.person">{{ 'records.employee' | translate }}: <b>{{ data.person.name }}</b></div>
      <app-perf-person-picker *ngIf="!data.person" (picked)="person = $event; render()"></app-perf-person-picker>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.template' | translate }}</mat-label>
          <mat-select [(ngModel)]="templateId" (selectionChange)="render()">
            <mat-option [value]="null">{{ 'er.freeText' | translate }}</mat-option>
            <mat-option *ngFor="let t of templates" [value]="t.id">{{ t.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.letterTypeLabel' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.type">
            <mat-option *ngFor="let t of types" [value]="t">{{ ('er.letterType.' + t) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.subject' | translate }}</mat-label>
        <input matInput [(ngModel)]="m.subject" maxlength="300" required />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.body' | translate }}</mat-label>
        <textarea matInput rows="14" [(ngModel)]="m.body" maxlength="10000" required></textarea>
      </mat-form-field>
      <mat-checkbox [(ngModel)]="m.requiresSignature">{{ 'er.requiresSignatureLetter' | translate }}</mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!target || !m.subject?.trim() || !m.body?.trim() || saving" (click)="save()"><mat-icon>send</mat-icon>{{ 'er.issue' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class IssueLetterDialogComponent implements OnInit {
  person: PerfPerson | null = null;
  templates: LetterTemplate[] = [];
  templateId: number | null = null;
  types = LETTER_TYPES;
  m: any = { type: 'General', subject: '', body: '', requiresSignature: true };
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<IssueLetterDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { person?: PerfPerson; caseId?: number }) {}

  get target(): PerfPerson | null {
    return this.data.person ?? this.person;
  }

  ngOnInit(): void {
    this.http.GET(Api.templates).subscribe((r) => (this.templates = listOf<LetterTemplate>(r).filter((t) => t.isActive)));
  }

  render(): void {
    if (!this.templateId || !this.target) return;
    this.http.POST(Api.renderLetter, { templateId: this.templateId, userId: this.target.id, caseId: this.data.caseId ?? null }).subscribe((res) => {
      if (!res?.isSuccess) return;
      this.m = { type: res.data.type, subject: res.data.subject, body: res.data.body, requiresSignature: res.data.requiresSignature };
    });
  }

  save(): void {
    this.saving = true;
    this.http.POST(Api.issueLetter, { ...this.m, userId: this.target!.id, caseId: this.data.caseId ?? null, templateId: this.templateId }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'er.letterIssued')) this.ref.close(true);
    });
  }
}

// ============================================================================ setup

/** /relations/setup — the violations and penalties list, and the letter templates. */
@Component({
  selector: 'app-er-setup',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms">
          <mat-tab [label]="'er.violationsList' | translate">
            <div class="callout warn m-t-12">{{ 'er.legalReview' | translate }}</div>
            <div class="rec-toolbar">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
                <mat-label>{{ 'er.searchViolation' | translate }}</mat-label>
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="search" />
              </mat-form-field>
              <span class="spacer"></span>
              <button mat-stroked-button (click)="loadDefaults()"><mat-icon>playlist_add</mat-icon>{{ 'er.loadDefaults' | translate }}</button>
              <button mat-flat-button color="primary" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'er.addViolation' | translate }}</button>
            </div>
            <ng-container *ngFor="let cat of categories">
              <ng-container *ngIf="byCategory(cat).length">
                <div class="section-label m-t-12">{{ ('er.category.' + cat) | translate }}</div>
                <table class="lines">
                  <tbody>
                    <tr *ngFor="let v of byCategory(cat)" [style.opacity]="v.isActive ? 1 : 0.5">
                      <td class="nowrap" dir="ltr">{{ v.code }}</td>
                      <td>{{ v.name }}<small class="muted-text d-block" *ngIf="v.casesCount">{{ 'er.casesCount' | translate: { n: v.casesCount } }}</small></td>
                      <td><div class="steps"><span class="step" *ngFor="let s of v.steps"><b>{{ s.occurrence }}</b><app-er-penalty [type]="s.penaltyType" [value]="s.value"></app-er-penalty></span></div></td>
                      <td class="act">
                        <button mat-icon-button (click)="edit(v)"><mat-icon>edit</mat-icon></button>
                        <button mat-icon-button color="warn" (click)="remove(v)"><mat-icon>delete_outline</mat-icon></button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </ng-container>
            </ng-container>
            <div class="empty" *ngIf="!violations.length">{{ 'er.noViolations' | translate }}</div>
          </mat-tab>
          <mat-tab [label]="'er.templates' | translate">
            <div class="rec-toolbar">
              <span class="muted-text small">{{ 'er.templatesHint' | translate }}</span>
              <span class="spacer"></span>
              <button mat-flat-button color="primary" (click)="editTemplate(null)"><mat-icon>add</mat-icon>{{ 'er.addTemplate' | translate }}</button>
            </div>
            <table class="lines" *ngIf="templates.length; else noT">
              <tbody>
                <tr *ngFor="let t of templates" [style.opacity]="t.isActive ? 1 : 0.5">
                  <td><b>{{ t.name }}</b><small class="muted-text d-block">{{ ('er.letterType.' + t.type) | translate }}</small></td>
                  <td class="small">{{ t.subject }}</td>
                  <td class="small">{{ (t.requiresSignature ? 'er.needsSignature' : 'er.noSignature') | translate }}</td>
                  <td class="act">
                    <button mat-icon-button (click)="editTemplate(t)"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button color="warn" (click)="removeTemplate(t)"><mat-icon>delete_outline</mat-icon></button>
                  </td>
                </tr>
              </tbody>
            </table>
            <ng-template #noT><div class="empty">{{ 'er.noTemplates' | translate }}</div></ng-template>
          </mat-tab>
        </mat-tab-group>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./relations.scss'],
})
export class ErSetupComponent implements OnInit {
  violations: Violation[] = [];
  templates: LetterTemplate[] = [];
  categories = CATEGORIES;
  search = '';
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.http.GET(Api.violations, [{ key: 'all', value: true }]).subscribe((r) => (this.violations = listOf<Violation>(r)));
    this.http.GET(Api.templates).subscribe((r) => (this.templates = listOf<LetterTemplate>(r)));
  }
  byCategory(cat: string): Violation[] {
    const s = this.search.trim().toLowerCase();
    return this.violations.filter((v) => v.category === cat && (!s || v.name.toLowerCase().includes(s) || v.code.toLowerCase().includes(s)));
  }
  async loadDefaults(): Promise<void> {
    if (!(await this.alert.confirm('er.confirmDefaults', {}, 'er.loadDefaults'))) return;
    this.http.POST(Api.loadDefaults, {}).subscribe((res) => {
      if (res?.isSuccess) this.alert.success('er.defaultsLoaded', { v: res.data?.violations ?? 0, t: res.data?.templates ?? 0 });
      else this.alert.fromResponse(res);
      this.load();
    });
  }
  edit(v: Violation | null): void {
    this.dialog.open(ViolationDialogComponent, { width: '720px', data: v }).afterClosed().subscribe((ok) => ok && this.load());
  }
  async remove(v: Violation): Promise<void> {
    if (!(await this.alert.confirm('er.confirmDeleteViolation', { name: v.code }, 'actions.delete', true))) return;
    this.http.POST(Api.deleteViolation, v.id).subscribe((res) => {
      if (res?.isSuccess) this.alert.success(res.message === 'Deleted' ? 'shared.deletedSuccessfully' : 'er.deactivated');
      else this.alert.fromResponse(res);
      this.load();
    });
  }
  editTemplate(t: LetterTemplate | null): void {
    this.dialog.open(TemplateDialogComponent, { width: '760px', data: t }).afterClosed().subscribe((ok) => ok && this.load());
  }
  async removeTemplate(t: LetterTemplate): Promise<void> {
    if (!(await this.alert.confirm('er.confirmDeleteTemplate', { name: t.name }, 'actions.delete', true))) return;
    this.http.POST(Api.deleteTemplate, t.id).subscribe((res) => this.alert.fromResponse(res, 'shared.deletedSuccessfully') && this.load());
  }
}

@Component({
  selector: 'app-er-violation-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'er.editViolation' : 'er.addViolation') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.code' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.code" maxlength="20" required dir="ltr" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.categoryLabel' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.category">
            <mat-option *ngFor="let c of categories" [value]="c">{{ ('er.category.' + c) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.violationName' | translate }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="m.name" maxlength="400" required></textarea>
      </mat-form-field>
      <div class="section-label">{{ 'er.stepsLabel' | translate }}</div>
      <div class="step-row" *ngFor="let s of m.steps; let i = index">
        <b>{{ i + 1 }}</b>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-select [(ngModel)]="s.penaltyType">
            <mat-option *ngFor="let t of types" [value]="t">{{ ('er.penaltyType.' + t) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <input matInput type="number" min="0" step="0.5" [(ngModel)]="s.value" [disabled]="!needs(s.penaltyType)" dir="ltr"
            [placeholder]="(s.penaltyType === 'WagePercent' ? 'er.percent' : 'er.days') | translate" />
        </mat-form-field>
        <button mat-icon-button color="warn" (click)="m.steps.splice(i, 1)" [disabled]="m.steps.length === 1"><mat-icon>close</mat-icon></button>
      </div>
      <button mat-button (click)="m.steps.push({ penaltyType: 'Warning', value: 0 })" [disabled]="m.steps.length >= 6"><mat-icon>add</mat-icon>{{ 'er.addStep' | translate }}</button>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'er.description' | translate }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="m.description" maxlength="1000"></textarea>
      </mat-form-field>
      <mat-slide-toggle [(ngModel)]="m.isActive">{{ 'er.active' | translate }}</mat-slide-toggle>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.code?.trim() || !m.name?.trim() || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class ViolationDialogComponent {
  m: any;
  categories = CATEGORIES;
  types = PENALTY_TYPES;
  needs = needsValue;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ViolationDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: Violation | null) {
    this.m = data
      ? { ...data, steps: data.steps.map((s) => ({ ...s })) }
      : { id: 0, code: '', name: '', description: '', category: 'WorkHours', isActive: true, sortOrder: 0, steps: [{ penaltyType: 'Warning' as PenaltyType, value: 0 }] };
  }
  save(): void {
    this.saving = true;
    const body = { ...this.m, steps: this.m.steps.map((s: any, i: number) => ({ occurrence: i + 1, penaltyType: s.penaltyType, value: needsValue(s.penaltyType) ? +s.value || 0 : 0 })) };
    this.http.POST(Api.saveViolation, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

@Component({
  selector: 'app-er-template-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'er.editTemplate' : 'er.addTemplate') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.templateName' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.name" maxlength="150" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.letterTypeLabel' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.type">
            <mat-option *ngFor="let t of types" [value]="t">{{ ('er.letterType.' + t) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.subject' | translate }}</mat-label>
        <input matInput [(ngModel)]="m.subject" maxlength="300" required />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.body' | translate }}</mat-label>
        <textarea matInput rows="12" [(ngModel)]="m.body" maxlength="8000" required #body></textarea>
      </mat-form-field>
      <div class="small muted-text m-b-12">{{ 'er.placeholders' | translate }}</div>
      <div class="chip-list m-b-12"><button type="button" class="ph" *ngFor="let p of placeholders" (click)="insert(body, p)" dir="ltr">{{ tag(p) }}</button></div>
      <mat-checkbox [(ngModel)]="m.requiresSignature" class="d-block">{{ 'er.requiresSignatureLetter' | translate }}</mat-checkbox>
      <mat-slide-toggle [(ngModel)]="m.isActive">{{ 'er.active' | translate }}</mat-slide-toggle>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.name?.trim() || !m.subject?.trim() || !m.body?.trim() || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class TemplateDialogComponent {
  m: any;
  types = LETTER_TYPES;
  placeholders = PLACEHOLDERS;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<TemplateDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: LetterTemplate | null) {
    this.m = data ? { ...data } : { id: 0, type: 'General', name: '', subject: '', body: '', requiresSignature: true, isActive: true };
  }
  tag = (p: string) => '{' + '{' + p + '}' + '}';
  insert(el: HTMLTextAreaElement, p: string): void {
    const tag = '{{' + p + '}}';
    const at = el.selectionStart ?? this.m.body.length;
    this.m.body = this.m.body.slice(0, at) + tag + this.m.body.slice(el.selectionEnd ?? at);
    setTimeout(() => {
      el.focus();
      el.selectionStart = el.selectionEnd = at + tag.length;
    });
  }
  save(): void {
    this.saving = true;
    this.http.POST(Api.saveTemplate, this.m).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}
