import { Component, EventEmitter, Inject, Input, NgModule, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { AuthService } from 'src/app/services/business/auth.service';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { WorkflowDelegationController } from 'src/base/APIs/WorkflowDelegationController';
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

/**
 * The approver hands his own waiting step to someone else: any employee (search by name or number) and a
 * required reason. Closes with true when done. (HR / admin use the reassign dialog for anyone's steps.)
 */
@Component({
  selector: 'app-forward-approval-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'approvalForward.title' | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-note">
        <mat-icon>info</mat-icon>
        <span>{{ 'approvalForward.hint' | translate }}</span>
      </div>
      <div class="fw-label" *ngIf="data.label"><b>{{ data.label }}</b></div>
      <mat-form-field appearance="outline" class="w-100 m-t-12">
        <mat-label>{{ 'approvalForward.to' | translate }}</mat-label>
        <input matInput [matAutocomplete]="auto" [(ngModel)]="text" (ngModelChange)="typed($event)" [placeholder]="'approvalForward.searchHint' | translate" />
        <mat-icon matSuffix>search</mat-icon>
        <mat-autocomplete #auto="matAutocomplete" (optionSelected)="person = $event.option.value" [displayWith]="show">
          <mat-option *ngFor="let p of results" [value]="p">{{ p.name }} <small class="fw-muted">{{ p.code }} {{ p.jobName }}</small></mat-option>
        </mat-autocomplete>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'approvalForward.reason' | translate }}</mat-label>
        <textarea matInput rows="3" maxlength="200" [(ngModel)]="reason" required></textarea>
        <mat-hint align="end">{{ reason.length }}/200</mat-hint>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!person || !reason.trim() || busy" (click)="save()">
        <mat-icon>forward</mat-icon>{{ 'approvalForward.confirm' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .w-100 { width: 100%; }
      .m-t-12 { margin-top: 12px; }
      .fw-label { margin-top: 12px; font-size: 13px; }
      .fw-muted { color: var(--brand-text-muted); margin-inline-start: 6px; }
    `,
  ],
})
export class ForwardApprovalDialogComponent {
  person: { id: number; name: string; code?: string; jobName?: string } | null = null;
  text: any = '';
  results: any[] = [];
  reason = '';
  busy = false;
  private timer: any;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ReassignTarget,
    private ref: MatDialogRef<ForwardApprovalDialogComponent>,
    private http: HttpService,
    private alert: AlertService,
  ) {}

  show = (p: any): string => (typeof p === 'string' ? p : p?.name ?? '');

  typed(v: any): void {
    if (typeof v !== 'string') return;
    this.person = null;
    clearTimeout(this.timer);
    const q = v.trim();
    if (q.length < 2) {
      this.results = [];
      return;
    }
    this.timer = setTimeout(
      () =>
        this.http.GET(WorkflowDelegationController.searchUsers, [{ key: 'search', value: q }]).subscribe((res) => {
          this.results = res?.isSuccess && Array.isArray(res.data) ? res.data : [];
        }),
      300,
    );
  }

  save(): void {
    if (!this.person || !this.reason.trim()) return;
    this.busy = true;
    const body = { stepInstanceId: this.data.id, newAssigneeUserId: this.person.id, reason: this.reason.trim() };
    this.http.POST(WorkflowApprovalController.forwardStep, body).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'approvalForward.done')) this.ref.close(true);
    });
  }
}

/** Opens the forward dialog for the user's own waiting step; resolves true when it was forwarded. */
export function openForwardDialog(dialog: MatDialog, target: ReassignTarget): Promise<boolean> {
  return new Promise((resolve) =>
    dialog
      .open(ForwardApprovalDialogComponent, { width: '560px', maxWidth: '95vw', data: target })
      .afterClosed()
      .subscribe((ok) => resolve(!!ok)),
  );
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
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-note m-b-8" *ngIf="hasExpected">
      <mat-icon>schedule</mat-icon><span>{{ 'approvalReassign.expectedNote' | translate }}</span>
    </div>
    <div class="workflow-container" *ngIf="list.length; else none">
      <div class="col-lg-12 col-md-12 col-sm-12 col-xs-12 workflow-card" *ngFor="let step of list; let last = last" [class.as-expected]="step.isExpected">
        <div class="workflow-dot-wrapper">
          <div class="workflow-dot" [class.as-dot-expected]="step.isExpected" [ngStyle]="{ 'background-color': step.isExpected ? 'transparent' : color(step.status) }"></div>
          <div class="workflow-line" *ngIf="!last" [class.as-line-expected]="step.isExpected || list[list.indexOf(step) + 1]?.isExpected"></div>
        </div>
        <div class="workflow-content" *ngIf="step.isExpected; else doneStep">
          <div class="workflow-title workflow-statement">
            <img src="assets/images/icons/avatar.png" class="card-icon as-faded" alt="" />
            <span class="workflow-title-status">
              <span class="workflow-text">{{ step.approverKind === 'Role' ? (('approvalReassign.role' | translate) + ' ' + step.assignedToUserName) : step.assignedToUserName }}</span>
              <span class="as-badge">{{ 'approvalReassign.expected' | translate }}</span>
            </span>
          </div>
          <div class="workflow-description workflow-statement f-s-13 as-muted" *ngIf="step.approverKind">
            <mat-icon class="card-icon">account_tree</mat-icon>
            <span>{{ 'approvalReassign.kind.' + step.approverKind | translate }}</span>
          </div>
        </div>
        <ng-template #doneStep>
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
        </ng-template>
      </div>
    </div>
    <ng-template #none>
      <div class="ess-empty" *ngIf="!loading"><mat-icon>account_tree</mat-icon><p>{{ 'approvalReassign.noSteps' | translate }}</p></div>
    </ng-template>
  `,
  styleUrls: ['./approval-steps.component.scss'],
  styles: [
    `
      .ra-btn { margin-inline-start: 8px; }
      .card-icon.text-primary, .as-muted .card-icon { font-size: 20px; }
      .as-expected { opacity: 0.85; }
      .as-expected .workflow-text { color: var(--brand-text-muted); }
      .as-dot-expected { border: 2px dashed var(--brand-text-muted); box-sizing: border-box; }
      .as-line-expected { background: none !important; border-inline-start: 2px dashed color-mix(in srgb, var(--brand-text-muted) 50%, transparent); }
      .as-badge { display: inline-block; padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; border: 1px dashed var(--brand-text-muted); color: var(--brand-text-muted); }
      .as-muted { color: var(--brand-text-muted); }
      .as-faded { opacity: 0.5; }
      .m-b-8 { margin-bottom: 8px; }
    `,
  ],
})
export class ApprovalStepsComponent implements OnChanges {
  /** steps given by the page (done / waiting only) */
  @Input() steps: any[] | null | undefined = null;
  /** or: the request (workflow target entity + id) — the component loads done, waiting and expected steps */
  @Input() entity: string | null | undefined = null;
  @Input() entityId: number | string | null | undefined = null;
  /** request title for the reassign dialog */
  @Input() label = '';
  @Output() changed = new EventEmitter<void>();
  readonly canReassign: boolean;

  list: any[] = [];
  loading = false;

  constructor(private dialog: MatDialog, auth: AuthService, private http: HttpService) {
    this.canReassign = canReassignApprovals(auth);
  }

  get hasExpected(): boolean {
    return this.list.some((s) => s.isExpected);
  }

  ngOnChanges(): void {
    if (this.entity && this.entityId) this.load();
    else this.list = this.steps ?? [];
  }

  load(): void {
    this.loading = true;
    this.http.GET(WorkflowApprovalController.requestSteps, [
      { key: 'entity', value: this.entity },
      { key: 'id', value: this.entityId },
    ]).subscribe((res) => {
      this.loading = false;
      this.list = res?.isSuccess ? res.data?.steps ?? [] : this.steps ?? [];
    });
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
    if (await openReassignDialog(this.dialog, [{ id: step.id, assignee: step.assignedToUserName, label: this.label }])) {
      if (this.entity && this.entityId) this.load();
      this.changed.emit();
    }
  }
}

export interface RequestPreviewData {
  title: string;
  /** label (i18n key) + display value; status = show as a status badge */
  items: { label: string; value: string; status?: boolean }[];
  /** workflow target entity (LeaveRequests, ResignationRequests…) + record id: loads the approval steps */
  entity?: string;
  id?: number;
}

/** Preview of a request: its data and all approval steps (done, waiting and expected). */
@Component({
  selector: 'app-request-preview-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.title | translate }}</h2>
    <mat-dialog-content>
      <div class="rp-grid">
        <div class="rp-item" *ngFor="let it of data.items">
          <span class="rp-l">{{ it.label | translate }}</span>
          <app-status-badge *ngIf="it.status; else txt" [status]="it.value"></app-status-badge>
          <ng-template #txt><span class="rp-v">{{ it.value | translate }}</span></ng-template>
        </div>
      </div>
      <ng-container *ngIf="data.entity && data.id">
        <div class="rp-title"><mat-icon>account_tree</mat-icon>{{ 'approvalReassign.stepsTitle' | translate }}</div>
        <app-approval-steps [entity]="data.entity" [entityId]="data.id" [label]="data.title | translate"></app-approval-steps>
      </ng-container>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .rp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px 18px; margin-bottom: 8px; }
      .rp-item { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .rp-l { font-size: 12.5px; color: var(--brand-text-muted); }
      .rp-v { font-weight: 600; white-space: pre-line; word-break: break-word; }
      .rp-title { display: flex; align-items: center; gap: 6px; font-weight: 700; margin: 16px 0 6px; padding-top: 12px;
        border-top: 1px solid var(--brand-border, rgba(0, 0, 0, 0.08)); }
      .rp-title mat-icon { color: var(--brand-primary); }
    `,
  ],
})
export class RequestPreviewDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: RequestPreviewData) {}
}

export interface ApprovalFilters {
  targetEntity?: string | null;
  requesterUserId?: number | null;
  assignedToUserId?: number | null;
}

interface FilterPerson { id: number; name: string; code?: string; count: number; }

/** Request type, employee (and, for HR lists, approver) filters of an approvals list; options = what is in the list. */
@Component({
  selector: 'app-approval-filters',
  template: `
    <mat-form-field appearance="outline" class="af-field" subscriptSizing="dynamic">
      <mat-label>{{ 'approvalFilters.type' | translate }}</mat-label>
      <mat-select [(ngModel)]="v.targetEntity" (selectionChange)="emit()">
        <mat-option [value]="null">{{ 'approvalFilters.all' | translate }}</mat-option>
        <mat-option *ngFor="let t of types" [value]="t">{{ 'workflow.targetEntities.' + t | translate }}</mat-option>
      </mat-select>
    </mat-form-field>
    <mat-form-field appearance="outline" class="af-field" subscriptSizing="dynamic">
      <mat-label>{{ 'approvalFilters.employee' | translate }}</mat-label>
      <mat-select [(ngModel)]="v.requesterUserId" (selectionChange)="emit()" (openedChange)="requesterSearch = ''">
        <div class="af-search" *ngIf="requesters.length > 8">
          <input [(ngModel)]="requesterSearch" [placeholder]="'approvalFilters.search' | translate" (keydown)="$event.stopPropagation()" />
        </div>
        <mat-option [value]="null">{{ 'approvalFilters.all' | translate }}</mat-option>
        <mat-option *ngFor="let p of filter(requesters, requesterSearch)" [value]="p.id">
          {{ p.name }}<span class="af-muted" *ngIf="p.code"> · {{ p.code }}</span><span class="af-count">{{ p.count }}</span>
        </mat-option>
      </mat-select>
    </mat-form-field>
    <mat-form-field appearance="outline" class="af-field" subscriptSizing="dynamic" *ngIf="scope !== 'mine'">
      <mat-label>{{ 'approvalFilters.approver' | translate }}</mat-label>
      <mat-select [(ngModel)]="v.assignedToUserId" (selectionChange)="emit()" (openedChange)="approverSearch = ''">
        <div class="af-search" *ngIf="approvers.length > 8">
          <input [(ngModel)]="approverSearch" [placeholder]="'approvalFilters.search' | translate" (keydown)="$event.stopPropagation()" />
        </div>
        <mat-option [value]="null">{{ 'approvalFilters.all' | translate }}</mat-option>
        <mat-option *ngFor="let p of filter(approvers, approverSearch)" [value]="p.id">
          {{ p.name }}<span class="af-count">{{ p.count }}</span>
        </mat-option>
      </mat-select>
    </mat-form-field>
    <button mat-button *ngIf="v.targetEntity || v.requesterUserId || v.assignedToUserId" (click)="clear()">
      <mat-icon>filter_alt_off</mat-icon>{{ 'approvalFilters.clear' | translate }}
    </button>
  `,
  styles: [
    `
      :host { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; flex: 2 1 480px; }
      .af-field { width: 230px; }
      .af-muted { color: var(--brand-text-muted); font-size: 12px; }
      .af-count { margin-inline-start: 8px; font-size: 11px; padding: 0 7px; border-radius: 10px;
        background: color-mix(in srgb, var(--brand-text-muted) 14%, transparent); }
      .af-search { padding: 8px 12px; position: sticky; top: 0; background: var(--mat-select-panel-background-color, #fff); z-index: 1; }
      .af-search input { width: 100%; border: 1px solid var(--brand-border, #ddd); border-radius: 8px; padding: 6px 10px; font: inherit; outline: none; }
    `,
  ],
})
export class ApprovalFiltersComponent implements OnChanges {
  /** mine = my approvals; all / inactive = HR lists */
  @Input() scope: 'mine' | 'all' | 'inactive' = 'mine';
  @Output() changed = new EventEmitter<ApprovalFilters>();
  v: ApprovalFilters = { targetEntity: null, requesterUserId: null, assignedToUserId: null };
  types: string[] = [];
  requesters: FilterPerson[] = [];
  approvers: FilterPerson[] = [];
  requesterSearch = '';
  approverSearch = '';

  constructor(private http: HttpService) {}

  ngOnChanges(): void {
    this.reload();
  }

  /** refresh the options (after approvals the list changes) */
  reload(): void {
    this.http.GET(WorkflowApprovalController.filterOptions, [{ key: 'scope', value: this.scope }]).subscribe((res) => {
      if (!res?.isSuccess) return;
      this.types = res.data?.targetEntities ?? [];
      this.requesters = res.data?.requesters ?? [];
      this.approvers = res.data?.approvers ?? [];
    });
  }

  filter(list: FilterPerson[], q: string): FilterPerson[] {
    const s = (q ?? '').trim().toLowerCase();
    return s ? list.filter((p) => p.name.toLowerCase().includes(s) || (p.code ?? '').toLowerCase().includes(s)) : list;
  }

  emit(): void {
    this.changed.emit({ ...this.v });
  }

  clear(): void {
    this.v = { targetEntity: null, requesterUserId: null, assignedToUserId: null };
    this.emit();
  }
}

/** query params of the approvals list filters */
export function approvalFilterParams(f: ApprovalFilters | null | undefined): { key: string; value: any }[] {
  const out: { key: string; value: any }[] = [];
  if (f?.targetEntity) out.push({ key: 'TargetEntity', value: f.targetEntity });
  if (f?.requesterUserId) out.push({ key: 'RequesterUserId', value: f.requesterUserId });
  if (f?.assignedToUserId) out.push({ key: 'AssignedToUserId', value: f.assignedToUserId });
  return out;
}

@NgModule({
  declarations: [ReassignApprovalDialogComponent, ForwardApprovalDialogComponent, ApprovalStepsComponent, RequestPreviewDialogComponent, ApprovalFiltersComponent],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, PerfSharedModule],
  exports: [ReassignApprovalDialogComponent, ForwardApprovalDialogComponent, ApprovalStepsComponent, RequestPreviewDialogComponent, ApprovalFiltersComponent],
})
export class ApprovalSharedModule {}
