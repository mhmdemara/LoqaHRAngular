import { Component, EventEmitter, Inject, Input, OnChanges, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { Assessment, AssessmentResults, AssessmentStatuses, AssessmentTypes, toneCls } from '../recruitment.models';

/** Tests / assessments of one application (with their result files). */
@Component({
  selector: 'app-rec-assessments-panel',
  template: `
    <div class="rec-lines-head">
      <div class="ess-sub">{{ 'recruitment.assessments.hint' | translate }}</div>
      <button mat-flat-button color="primary" *ngIf="canManage" (click)="edit()"><mat-icon>add</mat-icon>{{ 'recruitment.assessments.add' | translate }}</button>
    </div>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-empty small" *ngIf="!loading && !items.length"><mat-icon>quiz</mat-icon><p>{{ 'recruitment.assessments.none' | translate }}</p></div>
    <div class="rec-assessment" *ngFor="let x of items">
      <div class="rec-lines-head">
        <div>
          <span class="f-w-600">{{ x.name }}</span>
          <span class="ess-chip">{{ 'recruitment.enums.assessmentType.' + x.type | translate }}</span>
          <app-status-badge [status]="x.status"></app-status-badge>
          <span class="ess-badge" [ngClass]="cls(x.result === 'Passed' ? 'success' : 'error')" *ngIf="x.result !== 'None'">{{ 'recruitment.enums.assessmentResult.' + x.result | translate }}</span>
          <div class="ess-sub">
            <ng-container *ngIf="x.provider">{{ x.provider }} · </ng-container>
            <ng-container *ngIf="x.scheduledAt">{{ x.scheduledAt | localizedDate: 'dd/MM/yyyy HH:mm' }}</ng-container>
            <ng-container *ngIf="x.score != null"> · {{ 'recruitment.assessments.score' | translate }} <b>{{ x.score }}</b><ng-container *ngIf="x.maxScore"> / {{ x.maxScore }}</ng-container></ng-container>
          </div>
        </div>
        <div class="ess-actions" *ngIf="canManage">
          <button mat-icon-button (click)="edit(x)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
          <button mat-icon-button color="warn" *ngIf="x.status !== 'Completed'" (click)="remove(x)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
        </div>
      </div>
      <p class="rec-pre ess-sub" *ngIf="x.notes">{{ x.notes }}</p>
      <app-rec-files entity="Assessment" [entityId]="x.id" [files]="x.files" [canUpload]="canManage" [canDelete]="canManage"
        [categories]="['AssessmentResult', 'Other']" (changed)="load()"></app-rec-files>
    </div>`,
})
export class AssessmentsPanelComponent implements OnChanges {
  @Input() applicationId!: number;
  @Input() canManage = false;
  @Output() changed = new EventEmitter<void>();
  items: Assessment[] = [];
  loading = false;
  cls = toneCls;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnChanges(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.applicationAssessments(this.applicationId)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.items = res.data ?? [];
    });
  }

  edit(x?: Assessment): void {
    this.dialog.open(AssessmentDialogComponent, { width: '640px', maxWidth: '96vw', data: x ?? { id: 0, applicationId: this.applicationId, type: 'Technical', name: '', status: 'Pending', result: 'None', files: [] } })
      .afterClosed().subscribe((m) => {
        if (!m) return;
        this.http.POST(RecruitmentController.saveAssessment, m).subscribe((res) => {
          if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) { this.load(); this.changed.emit(); }
        });
      });
  }

  async remove(x: Assessment): Promise<void> {
    if (!(await this.alert.confirm('recruitment.assessments.confirmDelete', { name: x.name }, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deleteAssessment(x.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.load();
    });
  }
}

@Component({
  selector: 'app-rec-assessment-dialog',
  template: `
    <h2 mat-dialog-title>{{ (m.id ? 'recruitment.assessments.edit' : 'recruitment.assessments.add') | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.common.name' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.name" maxlength="200" required /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.setup.type' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.type"><mat-option *ngFor="let t of types" [value]="t">{{ 'recruitment.enums.assessmentType.' + t | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.assessments.provider' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.provider" maxlength="200" /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.interviews.date' | translate }}</mat-label>
          <input matInput [matDatepicker]="dp" [(ngModel)]="date" />
          <mat-datepicker-toggle matSuffix [for]="dp"></mat-datepicker-toggle><mat-datepicker #dp></mat-datepicker></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.status' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.status"><mat-option *ngFor="let s of statuses" [value]="s">{{ 'statuses.' + s | translate }}</mat-option></mat-select></mat-form-field>
        <ng-container *ngIf="m.status === 'Completed'">
          <div class="rec-pair">
            <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.assessments.score' | translate }}</mat-label>
              <input matInput type="number" min="0" [(ngModel)]="m.score" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.assessments.maxScore' | translate }}</mat-label>
              <input matInput type="number" min="0" [(ngModel)]="m.maxScore" /></mat-form-field>
          </div>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.assessments.result' | translate }}</mat-label>
            <mat-select [(ngModel)]="m.result"><mat-option *ngFor="let r of results" [value]="r">{{ 'recruitment.enums.assessmentResult.' + r | translate }}</mat-option></mat-select></mat-form-field>
        </ng-container>
        <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.applications.notes' | translate }}</mat-label>
          <textarea matInput rows="3" maxlength="2000" [(ngModel)]="m.notes"></textarea></mat-form-field>
      </div>
      <div class="ess-note" *ngIf="m.status === 'Completed' && m.result === 'None'"><mat-icon>info</mat-icon>{{ 'recruitment.assessments.resultRequired' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!valid" (click)="ok()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class AssessmentDialogComponent {
  types = AssessmentTypes;
  statuses = AssessmentStatuses;
  results = AssessmentResults;
  m: Assessment;
  date: Date | null;

  constructor(@Inject(MAT_DIALOG_DATA) data: Assessment, private ref: MatDialogRef<AssessmentDialogComponent>) {
    this.m = { ...data };
    this.date = data.scheduledAt ? new Date(data.scheduledAt) : null;
  }

  get valid(): boolean {
    const scoreOk = this.m.score == null || this.m.maxScore == null || +this.m.score <= +this.m.maxScore;
    return !!this.m.name?.trim() && scoreOk && (this.m.status !== 'Completed' || this.m.result !== 'None');
  }

  ok(): void {
    const completed = this.m.status === 'Completed';
    this.ref.close({
      ...this.m, files: undefined, scheduledAt: this.date ? new Date(this.date.getFullYear(), this.date.getMonth(), this.date.getDate(), 9).toISOString() : null,
      score: completed && this.m.score != null && (this.m.score as any) !== '' ? +this.m.score : null,
      maxScore: completed && this.m.maxScore != null && (this.m.maxScore as any) !== '' ? +this.m.maxScore : null,
      result: completed ? this.m.result : 'None',
    });
  }
}
