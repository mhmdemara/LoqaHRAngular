import { Component, EventEmitter, Inject, Input, OnChanges, OnInit, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { TranslateService } from '@ngx-translate/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent } from '../common/recruitment-common';
import {
  CandidateDocCategories, Hiring, HiringListItem, HiringStatuses, PreEmployment, PreEmploymentItem, PreEmploymentTypes, apiDate,
} from '../recruitment.models';

/** Error list of a ResponseDTO (message + string[] data). */
export function errorsOf(res: any): string[] {
  const data = Array.isArray(res?.data) ? res.data : Array.isArray(res?.error) ? res.error : [];
  return [res?.message, ...data].filter((x) => !!x);
}

// =====================================================================================
//  Pre-employment checklist of one application (section 13)
// =====================================================================================

@Component({
  selector: 'app-rec-pre-employment-panel',
  template: `
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <ng-container *ngIf="pe">
      <div class="ess-empty small" *ngIf="!pe.started">
        <mat-icon>fact_check</mat-icon><p>{{ 'recruitment.pre.notStarted' | translate }}</p>
        <button mat-flat-button color="primary" *ngIf="canStart" (click)="start()"><mat-icon>play_arrow</mat-icon>{{ 'recruitment.pre.start' | translate }}</button>
      </div>
      <ng-container *ngIf="pe.started">
        <div class="rec-lines-head">
          <div>
            <div class="f-w-600">{{ 'recruitment.pre.progress' | translate: { done: pe.mandatoryDone, total: pe.mandatoryTotal } }}</div>
            <mat-progress-bar mode="determinate" class="rec-progress" [value]="pe.mandatoryTotal ? (100 * pe.mandatoryDone) / pe.mandatoryTotal : 0"></mat-progress-bar>
          </div>
          <div class="ess-actions">
            <span class="ess-badge bg-light-success text-success" *ngIf="pe.complete"><mat-icon class="rec-inline-icon">verified</mat-icon>{{ 'recruitment.pre.complete' | translate }}</span>
            <button mat-stroked-button *ngIf="pe.canManage" (click)="add()"><mat-icon>add</mat-icon>{{ 'recruitment.pre.addItem' | translate }}</button>
          </div>
        </div>
        <div class="ess-note m-t-8"><mat-icon>lock</mat-icon>{{ 'recruitment.pre.privacyNote' | translate }}</div>

        <div class="rec-pre-item" *ngFor="let i of pe.items" [attr.data-status]="i.status">
          <div class="rec-lines-head">
            <div class="rec-grow">
              <span class="f-w-600">{{ ar && i.nameAr ? i.nameAr : i.name }}</span>
              <span class="ess-chip" *ngIf="i.isMandatory">{{ 'recruitment.pre.mandatory' | translate }}</span>
              <span class="ess-chip" *ngIf="i.type !== 'Document'">{{ 'recruitment.enums.preType.' + i.type | translate }}</span>
              <app-status-badge [status]="i.status"></app-status-badge>
              <div class="ess-sub">
                <ng-container *ngIf="i.candidateUploads">{{ 'recruitment.pre.byCandidate' | translate }}</ng-container>
                <ng-container *ngIf="!i.candidateUploads">{{ 'recruitment.pre.byHr' | translate }}</ng-container>
                <ng-container *ngIf="i.submittedAt"> · {{ 'recruitment.pre.submitted' | translate }} {{ i.submittedAt | localizedDate: 'dd/MM/yyyy' }}</ng-container>
                <ng-container *ngIf="i.reviewedAt"> · {{ i.reviewedByName }} {{ i.reviewedAt | localizedDate: 'dd/MM/yyyy' }}</ng-container>
                <ng-container *ngIf="i.expiryDate"> · {{ 'recruitment.pre.expires' | translate }} {{ i.expiryDate | localizedDate: 'dd/MM/yyyy' }}</ng-container>
              </div>
              <div class="ess-sub text-error" *ngIf="i.rejectReason">{{ i.rejectReason }}</div>
              <div class="ess-sub rec-pre" *ngIf="i.notes">{{ i.notes }}</div>
            </div>
            <div class="ess-actions" *ngIf="pe.canManage">
              <button mat-flat-button color="primary" *ngIf="i.status !== 'Verified' && i.status !== 'Waived'" (click)="review(i, 'Verified')"><mat-icon>verified</mat-icon>{{ 'recruitment.pre.verify' | translate }}</button>
              <button mat-icon-button [matMenuTriggerFor]="m" [attr.aria-label]="'actions.more' | translate"><mat-icon>more_vert</mat-icon></button>
              <mat-menu #m="matMenu">
                <button mat-menu-item *ngIf="i.status !== 'Rejected'" (click)="review(i, 'Rejected')"><mat-icon>block</mat-icon>{{ 'recruitment.pre.reject' | translate }}</button>
                <button mat-menu-item *ngIf="!i.isMandatory && i.status !== 'Waived'" (click)="review(i, 'Waived')"><mat-icon>do_not_disturb_on</mat-icon>{{ 'recruitment.pre.waive' | translate }}</button>
                <button mat-menu-item *ngIf="i.status !== 'Pending'" (click)="review(i, 'Pending')"><mat-icon>undo</mat-icon>{{ 'recruitment.pre.reopen' | translate }}</button>
                <button mat-menu-item *ngIf="!i.isMandatory && i.status !== 'Verified'" (click)="remove(i)"><mat-icon>delete</mat-icon>{{ 'actions.delete' | translate }}</button>
              </mat-menu>
            </div>
          </div>
          <app-rec-files entity="PreEmploymentItem" [entityId]="i.id" [files]="i.files" [canUpload]="pe.canManage && i.status !== 'Verified'"
            [categories]="categoriesOf(i)" (changed)="load()"></app-rec-files>
        </div>
        <div class="m-t-16" *ngIf="pe.history.length">
          <div class="f-w-600 m-b-8">{{ 'recruitment.common.history' | translate }}</div>
          <app-rec-timeline [items]="pe.history" kind="status"></app-rec-timeline>
        </div>
      </ng-container>
    </ng-container>`,
})
export class PreEmploymentPanelComponent implements OnChanges {
  @Input() applicationId!: number;
  @Input() canStart = false;
  @Output() changed = new EventEmitter<void>();
  pe?: PreEmployment;
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private translate: TranslateService) {}

  get ar(): boolean { return this.translate.currentLang === 'ar'; }

  ngOnChanges(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.preEmployment(this.applicationId)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.pe = res.data;
    });
  }

  categoriesOf(i: PreEmploymentItem): string[] {
    if (i.type === 'ReferenceCheck') return ['ReferenceReport', 'Other'];
    if (i.type === 'BackgroundCheck') return ['BackgroundReport', 'Other'];
    return i.category && i.category !== 'Other' ? [i.category, 'Other'] : ['Other'];
  }

  start(): void {
    this.http.POST(RecruitmentController.startPreEmployment(this.applicationId)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.pre.started')) { this.load(); this.changed.emit(); }
    });
  }

  review(i: PreEmploymentItem, status: string): void {
    this.dialog.open(ReviewItemDialogComponent, { width: '520px', maxWidth: '95vw', data: { item: i, status } }).afterClosed().subscribe((ok) => {
      if (ok) { this.load(); this.changed.emit(); }
    });
  }

  add(): void {
    this.dialog.open(AddPreItemDialogComponent, { width: '560px', maxWidth: '95vw', data: { applicationId: this.applicationId } }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async remove(i: PreEmploymentItem): Promise<void> {
    if (!(await this.alert.confirm('recruitment.pre.confirmDelete', { name: i.name }, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deletePreEmploymentItem(i.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.load();
    });
  }
}

@Component({
  selector: 'app-rec-review-item-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'recruitment.pre.reviewTitle.' + data.status | translate }} · {{ data.item.name }}</h2>
    <mat-dialog-content>
      <div class="ess-note" *ngIf="data.status === 'Verified' && !data.item.files.length && data.item.type === 'Document'"><mat-icon>info</mat-icon>{{ 'recruitment.pre.noFileYet' | translate }}</div>
      <mat-form-field appearance="outline" class="w-100" *ngIf="data.status === 'Verified' && data.item.requiresExpiry">
        <mat-label>{{ 'recruitment.pre.expiryDate' | translate }}</mat-label>
        <input matInput [matDatepicker]="dp" [(ngModel)]="expiry" [min]="today" required />
        <mat-datepicker-toggle matSuffix [for]="dp"></mat-datepicker-toggle><mat-datepicker #dp></mat-datepicker>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" *ngIf="data.status === 'Verified'">
        <mat-label>{{ (data.item.type === 'Document' ? 'recruitment.pre.notes' : 'recruitment.pre.checkResult') | translate }}</mat-label>
        <textarea matInput rows="3" maxlength="2000" [(ngModel)]="notes" [required]="data.item.type !== 'Document' && !data.item.files.length"></textarea>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" *ngIf="data.status === 'Rejected' || data.status === 'Waived'">
        <mat-label>{{ 'recruitment.common.reason' | translate }}</mat-label>
        <textarea matInput rows="3" maxlength="1000" [(ngModel)]="reason" required></textarea>
        <mat-hint *ngIf="data.status === 'Rejected' && data.item.candidateUploads">{{ 'recruitment.pre.reasonSent' | translate }}</mat-hint>
      </mat-form-field>
      <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button [color]="data.status === 'Rejected' ? 'warn' : 'primary'" [disabled]="saving || !valid" (click)="save()">{{ 'actions.confirm' | translate }}</button>
    </mat-dialog-actions>`,
})
export class ReviewItemDialogComponent {
  expiry: Date | null;
  notes: string;
  reason = '';
  today = new Date();
  saving = false;
  errors: string[] = [];

  constructor(@Inject(MAT_DIALOG_DATA) public data: { item: PreEmploymentItem; status: string }, private ref: MatDialogRef<ReviewItemDialogComponent>, private http: HttpService, private alert: AlertService) {
    this.expiry = data.item.expiryDate ? new Date(data.item.expiryDate) : null;
    this.notes = data.item.notes ?? '';
  }

  get valid(): boolean {
    const s = this.data.status;
    if (s === 'Verified') return (!this.data.item.requiresExpiry || !!this.expiry) && (this.data.item.type === 'Document' || this.data.item.files.length > 0 || !!this.notes.trim());
    if (s === 'Rejected' || s === 'Waived') return !!this.reason.trim();
    return true;
  }

  save(): void {
    this.saving = true;
    this.errors = [];
    this.http.POST(RecruitmentController.reviewPreEmploymentItem(this.data.item.id), { status: this.data.status, expiryDate: apiDate(this.expiry), reason: this.reason, notes: this.notes })
      .subscribe((res) => {
        this.saving = false;
        if (!res.isSuccess) { this.errors = errorsOf(res); return; }
        this.alert.success('shared.savedSuccessfully');
        this.ref.close(true);
      });
  }
}

@Component({
  selector: 'app-rec-add-pre-item-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'recruitment.pre.addItem' | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.name' | translate }}</mat-label><input matInput [(ngModel)]="m.name" maxlength="150" required /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.setup.nameAr' | translate }}</mat-label><input matInput [(ngModel)]="m.nameAr" maxlength="150" dir="rtl" /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.setup.type' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.type"><mat-option *ngFor="let t of types" [value]="t">{{ 'recruitment.enums.preType.' + t | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline" *ngIf="m.type === 'Document'"><mat-label>{{ 'recruitment.pre.docType' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.category"><mat-option *ngFor="let c of cats" [value]="c">{{ 'recruitment.enums.fileCategory.' + c | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.pre.instructions' | translate }}</mat-label><input matInput [(ngModel)]="m.instructions" maxlength="500" /></mat-form-field>
      </div>
      <div class="rec-toggle-row">
        <mat-checkbox color="primary" [(ngModel)]="m.isMandatory">{{ 'recruitment.pre.mandatory' | translate }}</mat-checkbox>
        <mat-checkbox color="primary" [(ngModel)]="m.candidateUploads" [disabled]="m.type !== 'Document'">{{ 'recruitment.pre.byCandidate' | translate }}</mat-checkbox>
        <mat-checkbox color="primary" [(ngModel)]="m.requiresExpiry">{{ 'recruitment.pre.requiresExpiry' | translate }}</mat-checkbox>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.name.trim()" (click)="save()">{{ 'actions.add' | translate }}</button>
    </mat-dialog-actions>`,
})
export class AddPreItemDialogComponent {
  types = PreEmploymentTypes;
  cats = CandidateDocCategories;
  m: any = { name: '', type: 'Document', category: 'Other', isMandatory: false, candidateUploads: true, requiresExpiry: false };

  constructor(@Inject(MAT_DIALOG_DATA) public data: { applicationId: number }, private ref: MatDialogRef<AddPreItemDialogComponent>, private http: HttpService, private alert: AlertService) {}

  save(): void {
    this.http.POST(RecruitmentController.addPreEmploymentItem, { ...this.m, applicationId: this.data.applicationId }).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

// =====================================================================================
//  Hiring record of one application (section 14)
// =====================================================================================

@Component({
  selector: 'app-rec-hiring-panel',
  template: `
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-empty small" *ngIf="!loading && !h"><mat-icon>badge</mat-icon><p>{{ 'recruitment.hiring.noOffer' | translate }}</p></div>
    <ng-container *ngIf="h">
      <div class="rec-lines-head">
        <div>
          <span class="f-w-600">{{ h.hireNumber || ('recruitment.hiring.new' | translate) }}</span>
          <app-status-badge [status]="h.status" [tone]="tone(h.status)"></app-status-badge>
          <span class="ess-chip">{{ 'recruitment.hiring.mode.' + h.integrationMode | translate }}</span>
          <div class="ess-sub" *ngIf="h.employeeNumber">{{ 'recruitment.hiring.employeeNumber' | translate }}: <b>{{ h.employeeNumber }}</b>
            · {{ h.completedAt | localizedDate: 'dd/MM/yyyy HH:mm' }}</div>
        </div>
        <div class="ess-actions">
          <a mat-stroked-button color="primary" *ngIf="h.onboardingPlanId" [routerLink]="['/recruitment/onboarding', h.onboardingPlanId]"><mat-icon>how_to_reg</mat-icon>{{ 'recruitment.hiring.openOnboarding' | translate }}</a>
          <button mat-stroked-button *ngIf="h.canEdit" [disabled]="saving" (click)="save()"><mat-icon>save</mat-icon>{{ 'actions.save' | translate }}</button>
          <button mat-flat-button color="primary" *ngIf="h.status === 'Draft' && h.id" [disabled]="saving || !h.canSubmit" (click)="submit()"><mat-icon>send</mat-icon>{{ 'recruitment.hiring.submit' | translate }}</button>
          <button mat-flat-button color="primary" *ngIf="h.canRetry" (click)="action('retry')"><mat-icon>refresh</mat-icon>{{ 'recruitment.hiring.retry' | translate }}</button>
          <button mat-stroked-button *ngIf="h.canCompleteManually" (click)="complete()"><mat-icon>pin</mat-icon>{{ 'recruitment.hiring.enterNumber' | translate }}</button>
          <button mat-icon-button color="warn" *ngIf="h.canCancel" (click)="cancel()" [matTooltip]="'actions.cancel' | translate"><mat-icon>block</mat-icon></button>
        </div>
      </div>

      <div class="ess-note warning" *ngIf="h.missing.length && h.status !== 'Completed' && h.status !== 'Cancelled'"><mat-icon>rule</mat-icon>
        <div><b>{{ 'recruitment.hiring.br12' | translate }}</b><ul><li *ngFor="let x of h.missing">{{ x }}</li></ul></div></div>
      <div class="ess-note" *ngFor="let w of h.warnings"><mat-icon>person_search</mat-icon>{{ w }}</div>
      <div class="ess-note error" *ngIf="h.lastError && h.status !== 'Completed'"><mat-icon>sync_problem</mat-icon>
        <div>{{ h.lastError }}<div class="ess-sub" *ngIf="h.nextAttemptAt">{{ 'recruitment.hiring.nextAttempt' | translate }} {{ h.nextAttemptAt | localizedDate: 'dd/MM/yyyy HH:mm' }}</div></div></div>
      <div class="ess-note" *ngIf="h.status === 'Ready' || h.status === 'Sent'"><mat-icon>cloud_sync</mat-icon>{{ 'recruitment.hiring.waitingErp.' + h.integrationMode | translate }}</div>
      <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>

      <fieldset class="rec-fieldset" [disabled]="!h.canEdit">
        <div class="f-w-600 m-t-8 m-b-8">{{ 'recruitment.hiring.identity' | translate }}</div>
        <div class="ess-form-grid">
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.profile.fullName' | translate }}</mat-label><input matInput [value]="h.fullName" disabled /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.hiring.nationalId' | translate }}</mat-label>
            <input matInput [(ngModel)]="m.nationalId" maxlength="30" required autocomplete="off" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.profile.nationality' | translate }}</mat-label><input matInput [(ngModel)]="m.nationality" maxlength="80" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.profile.dateOfBirth' | translate }}</mat-label>
            <input matInput [matDatepicker]="dob" [(ngModel)]="dob" /><mat-datepicker-toggle matSuffix [for]="dob"></mat-datepicker-toggle><mat-datepicker #dob></mat-datepicker></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.profile.mobile' | translate }}</mat-label><input matInput [(ngModel)]="m.mobile" maxlength="30" dir="ltr" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.profile.email' | translate }}</mat-label><input matInput [(ngModel)]="m.email" maxlength="256" dir="ltr" /></mat-form-field>
        </div>
        <div class="f-w-600 m-b-8">{{ 'recruitment.hiring.organisation' | translate }}</div>
        <div class="ess-form-grid">
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.jobTitle' | translate }}</mat-label><input matInput [value]="h.jobTitle" disabled /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.department' | translate }}</mat-label><input matInput [value]="h.departmentCode" disabled /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.branch' | translate }}</mat-label><input matInput [value]="h.branchName || '—'" disabled /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.section' | translate }}</mat-label><input matInput [(ngModel)]="m.section" maxlength="100" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.hiring.costCenter' | translate }}</mat-label><input matInput [(ngModel)]="m.costCenter" maxlength="50" /></mat-form-field>
          <app-rec-user-picker [(ngModel)]="m.managerId" [initialName]="h.managerName" label="recruitment.offers.reportingManager"></app-rec-user-picker>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.joiningDate' | translate }}</mat-label>
            <input matInput [matDatepicker]="jd" [(ngModel)]="joining" /><mat-datepicker-toggle matSuffix [for]="jd"></mat-datepicker-toggle><mat-datepicker #jd></mat-datepicker></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.hiring.contractRef' | translate }}</mat-label><input matInput [(ngModel)]="m.contractReference" maxlength="100" /></mat-form-field>
        </div>
      </fieldset>
      <div class="rec-summary-strip">
        <div class="rec-summary-item"><span class="ess-sub">{{ 'recruitment.offers.basic' | translate }}</span><b>{{ h.basicSalary | number: '1.0-2' }}</b></div>
        <div class="rec-summary-item"><span class="ess-sub">{{ 'recruitment.offers.housing' | translate }}</span><b>{{ h.housingAllowance | number: '1.0-2' }}</b></div>
        <div class="rec-summary-item"><span class="ess-sub">{{ 'recruitment.offers.transportation' | translate }}</span><b>{{ h.transportationAllowance | number: '1.0-2' }}</b></div>
        <div class="rec-summary-item"><span class="ess-sub">{{ 'recruitment.offers.gross' | translate }}</span><b>{{ h.grossSalary | number: '1.0-2' }}</b></div>
        <span class="ess-sub m-l-auto"><mat-icon class="rec-inline-icon">lock</mat-icon>{{ 'recruitment.hiring.fromOffer' | translate: { offer: h.offerNumber } }}</span>
      </div>

      <div *ngIf="h.logs.length">
        <div class="f-w-600 m-b-8">{{ 'recruitment.hiring.logs' | translate }}</div>
        <table class="rec-mini-table">
          <thead><tr><th>{{ 'recruitment.hiring.at' | translate }}</th><th>{{ 'recruitment.hiring.direction' | translate }}</th><th>{{ 'recruitment.common.status' | translate }}</th><th>{{ 'recruitment.hiring.message' | translate }}</th></tr></thead>
          <tbody><tr *ngFor="let l of h.logs">
            <td>{{ l.at | localizedDate: 'dd/MM/yyyy HH:mm' }}</td><td>{{ 'recruitment.enums.syncDirection.' + l.direction | translate }}</td>
            <td><mat-icon class="rec-inline-icon" [class.text-success]="l.success" [class.text-error]="!l.success">{{ l.success ? 'check_circle' : 'error' }}</mat-icon>{{ l.httpStatus }}</td>
            <td>{{ l.message }}</td></tr></tbody>
        </table>
      </div>
      <div class="m-t-16" *ngIf="h.history.length"><div class="f-w-600 m-b-8">{{ 'recruitment.common.history' | translate }}</div>
        <app-rec-timeline [items]="h.history"></app-rec-timeline></div>
    </ng-container>`,
})
export class HiringPanelComponent implements OnChanges {
  @Input() applicationId!: number;
  @Output() changed = new EventEmitter<void>();
  h?: Hiring | null;
  m: any = {};
  dob: Date | null = null;
  joining: Date | null = null;
  loading = false;
  saving = false;
  errors: string[] = [];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnChanges(): void { this.load(); }

  tone(s: string): string { return s === 'Completed' ? 'success' : s === 'Failed' ? 'error' : s === 'Cancelled' ? 'muted' : s === 'Draft' ? 'warning' : 'primary'; }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.hiringForApplication(this.applicationId)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.h = res.data;
      if (!this.h) return;
      const h = this.h;
      this.m = { nationalId: h.nationalId, nationality: h.nationality, mobile: h.mobile, email: h.email, section: h.section, costCenter: h.costCenter, managerId: h.managerId ?? null, contractReference: h.contractReference };
      this.dob = h.dateOfBirth ? new Date(h.dateOfBirth) : null;
      this.joining = h.joiningDate ? new Date(h.joiningDate) : null;
    });
  }

  save(then?: () => void): void {
    this.errors = [];
    this.saving = true;
    this.http.POST(RecruitmentController.saveHiring, { ...this.m, applicationId: this.applicationId, dateOfBirth: apiDate(this.dob), joiningDate: apiDate(this.joining) }).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) { this.errors = errorsOf(res); return; }
      if (then) then(); else { this.alert.success('shared.savedSuccessfully'); this.load(); this.changed.emit(); }
    });
  }

  submit(): void {
    this.save(async () => {
      if (!(await this.alert.confirm('recruitment.hiring.confirmSubmit'))) { this.load(); return; }
      this.http.POST(RecruitmentController.hiringAction('submit', this.h!.id)).subscribe((res) => {
        if (!res.isSuccess) { this.errors = errorsOf(res); this.load(); return; }
        this.alert.success('recruitment.hiring.submitted');
        this.load();
        this.changed.emit();
      });
    });
  }

  action(a: 'retry'): void {
    this.http.POST(RecruitmentController.hiringAction(a, this.h!.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.hiring.queued')) { this.load(); this.changed.emit(); }
    });
  }

  cancel(): void {
    this.dialog.open(RecReasonDialogComponent, { width: '480px', maxWidth: '95vw', data: { titleKey: 'recruitment.hiring.cancelTitle', danger: true } }).afterClosed().subscribe((r) => {
      if (!r) return;
      this.http.POST(RecruitmentController.hiringAction('cancel', this.h!.id), { reason: r.reason }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.hiring.cancelled')) { this.load(); this.changed.emit(); }
      });
    });
  }

  complete(): void {
    this.dialog.open(EmployeeNumberDialogComponent, { width: '420px', maxWidth: '95vw' }).afterClosed().subscribe((num) => {
      if (!num) return;
      this.http.POST(RecruitmentController.hiringAction('complete', this.h!.id), { employeeNumber: num }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.hiring.completed')) { this.load(); this.changed.emit(); }
      });
    });
  }
}

@Component({
  selector: 'app-rec-employee-number-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'recruitment.hiring.enterNumber' | translate }}</h2>
    <mat-dialog-content>
      <p class="m-b-16">{{ 'recruitment.hiring.enterNumberHint' | translate }}</p>
      <mat-form-field appearance="outline" class="w-100"><mat-label>{{ 'recruitment.hiring.employeeNumber' | translate }}</mat-label>
        <input matInput [(ngModel)]="num" maxlength="50" required cdkFocusInitial /></mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!num.trim()" (click)="ref.close(num.trim())">{{ 'actions.confirm' | translate }}</button>
    </mat-dialog-actions>`,
})
export class EmployeeNumberDialogComponent {
  num = '';
  constructor(public ref: MatDialogRef<EmployeeNumberDialogComponent>) {}
}

// =====================================================================================
//  Integration monitor (all hires)
// =====================================================================================

@Component({
  selector: 'app-rec-hiring-list',
  template: `
    <app-page-header subtitleKey="recruitment.hiring.subtitle"></app-page-header>
    <div class="rec-stage-strip m-b-16">
      <button type="button" class="rec-stage-pill" [class.active]="!status" (click)="status = null; pageIndex = 1; load()"><span class="n">{{ total }}</span><span class="l">{{ 'shared.all' | translate }}</span></button>
      <button type="button" class="rec-stage-pill" *ngFor="let s of statuses" [class.active]="status === s" (click)="status = s; pageIndex = 1; load()">
        <span class="l">{{ 'recruitment.enums.hiringStatus.' + s | translate }}</span></button>
    </div>
    <mat-card class="cardWithShadow ess-filter-card"><mat-card-content><div>
      <mat-form-field appearance="outline"><mat-label>{{ 'actions.search' | translate }}</mat-label>
        <input matInput [(ngModel)]="search" (keyup.enter)="pageIndex = 1; load()" /><mat-icon matSuffix>search</mat-icon></mat-form-field>
    </div></mat-card-content></mat-card>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="ess-table-wrap" *ngIf="rows.length; else empty">
          <table mat-table [dataSource]="rows" class="w-100 ess-table">
            <ng-container matColumnDef="hire">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.reference' | translate }}</th>
              <td mat-cell *matCellDef="let h"><a class="text-primary f-w-600" [routerLink]="['/recruitment/applications', h.applicationId]" [queryParams]="{ tab: 'hiring' }">{{ h.hireNumber }}</a>
                <span class="ess-sub">{{ h.createdAt | localizedDate: 'dd/MM/yyyy' }}</span></td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.candidate' | translate }}</th>
              <td mat-cell *matCellDef="let h">{{ h.fullName }}<span class="ess-sub">{{ h.jobTitle }} · {{ h.departmentCode }}</span></td>
            </ng-container>
            <ng-container matColumnDef="joining">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.offers.joiningDate' | translate }}</th>
              <td mat-cell *matCellDef="let h">{{ h.joiningDate | localizedDate: 'dd/MM/yyyy' }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.status' | translate }}</th>
              <td mat-cell *matCellDef="let h"><span class="ess-badge" [ngClass]="cls(h.status)">{{ 'recruitment.enums.hiringStatus.' + h.status | translate }}</span>
                <span class="ess-sub" *ngIf="h.employeeNumber">{{ h.employeeNumber }}</span>
                <span class="ess-sub text-error" *ngIf="h.lastError && h.status !== 'Completed'">{{ h.lastError }}</span></td>
            </ng-container>
            <ng-container matColumnDef="attempts">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.hiring.attempts' | translate }}</th>
              <td mat-cell *matCellDef="let h" class="ess-num">{{ h.attempts }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator *ngIf="total > pageSize" [length]="total" [pageSize]="pageSize" [pageIndex]="pageIndex - 1" [pageSizeOptions]="[10, 25, 50]" (page)="page($event)"></mat-paginator>
        <ng-template #empty><div class="ess-empty"><mat-icon>badge</mat-icon><p>{{ 'recruitment.hiring.empty' | translate }}</p></div></ng-template>
      </mat-card-content>
    </mat-card>`,
})
export class HiringListComponent implements OnInit {
  rows: HiringListItem[] = [];
  statuses = HiringStatuses;
  columns = ['hire', 'name', 'joining', 'status', 'attempts'];
  status: string | null = null;
  search = '';
  pageIndex = 1;
  pageSize = 25;
  total = 0;
  loading = false;

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void { this.load(); }

  cls(s: string): string {
    return s === 'Completed' ? 'bg-light-success text-success' : s === 'Failed' ? 'bg-light-error text-error' : s === 'Draft' ? 'bg-light-warning text-warning' : s === 'Cancelled' ? 'bg-light text-muted' : 'bg-light-primary text-primary';
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getHires, [{ key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }, { key: 'status', value: this.status }, { key: 'search', value: this.search }])
      .subscribe((res) => {
        this.loading = false;
        if (!this.alert.fromResponse(res)) return;
        this.rows = res.data ?? [];
        this.total = res.dataPages?.total ?? this.rows.length;
      });
  }

  page(e: PageEvent): void { this.pageIndex = e.pageIndex + 1; this.pageSize = e.pageSize; this.load(); }
}
