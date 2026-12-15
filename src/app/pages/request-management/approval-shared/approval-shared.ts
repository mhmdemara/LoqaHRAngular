import { Component, EventEmitter, Inject, Input, NgModule, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { AuthService } from 'src/app/services/business/auth.service';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { REQUEST_STATUS_COLORS } from 'src/base/config/brand';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfSharedModule } from '../../performance/perf-shared.module';
import { PerfPerson } from '../../performance/performance.models';
import { SharedModule } from '../../shared/shared.module';

/** HR / admin may move pending approvals to another approver. */
export const canReassignApprovals = (auth: AuthService): boolean =>
  auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);

export interface ReassignTarget {
  /** step instance id */
  id: number;
  /** current approver (or role) */
  assignee?: string;
  /** request type / requester, shown in the dialog */
  label?: string;
}

/** Picks the new approver (+ reason) and moves the pending steps to him. Closes with true when done. */
@Component({
  selector: 'app-reassign-approval-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'approvalReassign.title' | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-note">
        <mat-icon>info</mat-icon>
        <span>{{ (data.length === 1 ? 'approvalReassign.hintOne' : 'approvalReassign.hintMany') | translate: { n: data.length } }}</span>
      </div>
      <ul class="ra-list" *ngIf="data.length <= 6">
        <li *ngFor="let t of data">
          <b *ngIf="t.label">{{ t.label }}</b>
          <span class="ra-muted" *ngIf="t.assignee">{{ 'approvalReassign.currentApprover' | translate }}: {{ t.assignee }}</span>
        </li>
      </ul>
      <app-perf-person-picker label="approvalReassign.newApprover" (picked)="person = $event"></app-perf-person-picker>
      <mat-form-field appearance="outline" class="w-100 m-t-12">
        <mat-label>{{ 'approvalReassign.reason' | translate }}</mat-label>
        <textarea matInput rows="3" maxlength="200" [(ngModel)]="reason" [placeholder]="'approvalReassign.reasonHint' | translate"></textarea>
        <mat-hint align="end">{{ reason.length }}/200</mat-hint>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!person || busy" (click)="save()">
        <mat-icon>swap_horiz</mat-icon>{{ 'approvalReassign.confirm' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .w-100 { width: 100%; }
      .m-t-12 { margin-top: 12px; }
      .ra-list { margin: 0 0 12px; padding-inline-start: 18px; font-size: 13px; line-height: 1.8; }
      .ra-muted { color: var(--brand-text-muted); margin-inline-start: 8px; }
    `,
  ],
})
export class ReassignApprovalDialogComponent {
  person: PerfPerson | null = null;
  reason = '';
  busy = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ReassignTarget[],
    private ref: MatDialogRef<ReassignApprovalDialogComponent>,
    private http: HttpService,
    private alert: AlertService,
  ) {}

  save(): void {
    if (!this.person) return;
    this.busy = true;
    const body = { stepInstanceIds: this.data.map((t) => t.id), newAssigneeUserId: this.person.id, reason: this.reason.trim() || null };
    this.http.POST(WorkflowApprovalController.reassignSteps, body).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'approvalReassign.done')) this.ref.close(true);
    });
  }
}

/** Opens the reassign dialog; resolves true when the steps were moved. */
export function openReassignDialog(dialog: MatDialog, targets: ReassignTarget[]): Promise<boolean> {
  return new Promise((resolve) =>
    dialog
      .open(ReassignApprovalDialogComponent, { width: '560px', maxWidth: '95vw', data: targets })
      .afterClosed()
      .subscribe((ok) => resolve(!!ok)),
  );
}

/**
 * Approval steps of a request (timeline): approver or role, status, date and time, comment, who really acted,
 * the approver a step was taken from; HR / admin get a "reassign" button on the step that is waiting.
 */
@Component({
  selector: 'app-approval-steps',
  template: `
    <div class="workflow-container" *ngIf="steps?.length; else none">
      <div class="col-lg-12 col-md-12 col-sm-12 col-xs-12 workflow-card" *ngFor="let step of steps; let last = last">
        <div class="workflow-dot-wrapper">
          <div class="workflow-dot" [ngStyle]="{ 'background-color': color(step.status) }"></div>
          <div class="workflow-line" *ngIf="!last"></div>
        </div>
        <div class="workflow-content">
          <div class="workflow-title workflow-statement">
            <img src="assets/images/icons/avatar.png" class="card-icon" alt="" />
            <span class="workflow-title-status">
              <span class="workflow-text">{{ step.status === 'Skipped' ? ('statuses.Skipped' | translate) : step.assignedToUserName }}</span>
              <app-status-badge [status]="step.status"></app-status-badge>
              <button mat-stroked-button color="primary" class="ra-btn" *ngIf="canReassign && step.status === 'PendingApproval'" (click)="reassign(step)">
                <mat-icon>swap_horiz</mat-icon>{{ 'approvalReassign.action' | translate }}
              </button>
            </span>
          </div>
          <div class="workflow-description workflow-statement f-s-13" *ngIf="step.reassignedFromUserName">
            <mat-icon class="card-icon text-primary">swap_horiz</mat-icon>
            <span>{{ 'approvalReassign.from' | translate: { name: step.reassignedFromUserName } }}</span>
          </div>
          <div class="workflow-description workflow-statement f-s-13" *ngIf="step.actionByUserName && step.actionByUserName !== step.assignedToUserName">
            <mat-icon class="card-icon text-primary">how_to_reg</mat-icon>
            <span>
              {{ 'pendingRequests.actionBy' | translate: { name: step.actionByUserName } }}
              <ng-container *ngIf="step.onBehalfOfUserName">· {{ 'pendingRequests.onBehalfOf' | translate: { name: step.onBehalfOfUserName } }}</ng-container>
            </span>
          </div>
          <span class="date-time-wrapper workflow-statement" *ngIf="step.actionDate">
            <img src="assets/images/icons/calendar.png" class="card-icon" alt="" />
            <span>{{ step.actionDate | localizedDate: 'd MMM y' }}</span>
          </span>
          <span class="date-time-wrapper workflow-statement" *ngIf="step.actionDate">
            <img src="assets/images/icons/time.png" class="card-icon" alt="" />
            <span>{{ step.actionDate | localizedDate: 'shortTime' }}</span>
          </span>
          <span class="date-time-wrapper workflow-statement">
            <img src="assets/images/icons/comment.png" class="card-icon" alt="" />
            <span>{{ step.comment || ('shared.notExist' | translate) }}</span>
          </span>
        </div>
      </div>
    </div>
    <ng-template #none>
      <div class="ess-empty"><mat-icon>account_tree</mat-icon><p>{{ 'approvalReassign.noSteps' | translate }}</p></div>
    </ng-template>
  `,
  styleUrls: ['./approval-steps.component.scss'],
  styles: [`.ra-btn { margin-inline-start: 8px; } .card-icon.text-primary { font-size: 20px; }`],
})
export class ApprovalStepsComponent {
  @Input() steps: any[] | null | undefined = [];
  /** request title for the reassign dialog */
  @Input() label = '';
  @Output() changed = new EventEmitter<void>();
  readonly canReassign: boolean;

  constructor(private dialog: MatDialog, auth: AuthService) {
    this.canReassign = canReassignApprovals(auth);
  }

  color(status: string): string {
    switch (status) {
      case 'Approved':
        return REQUEST_STATUS_COLORS.approved;
      case 'PendingApproval':
        return REQUEST_STATUS_COLORS.pending;
      case 'Rejected':
        return REQUEST_STATUS_COLORS.rejected;
      case 'Submitted':
        return REQUEST_STATUS_COLORS.info;
      default:
        return REQUEST_STATUS_COLORS.none;
    }
  }

  async reassign(step: any): Promise<void> {
    if (await openReassignDialog(this.dialog, [{ id: step.id, assignee: step.assignedToUserName, label: this.label }])) this.changed.emit();
  }
}

@NgModule({
  declarations: [ReassignApprovalDialogComponent, ApprovalStepsComponent],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, PerfSharedModule],
  exports: [ReassignApprovalDialogComponent, ApprovalStepsComponent],
})
export class ApprovalSharedModule {}
