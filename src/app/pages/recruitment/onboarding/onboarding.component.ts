import { Component, Inject, Injector, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { TranslateService } from '@ngx-translate/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent, RecruitmentAccessService } from '../common/recruitment-common';
import { errorsOf } from '../hiring/hiring.component';
import { OnboardingCategories, OnboardingParties, OnboardingPlan, OnboardingPlanListItem, OnboardingTask, OnboardingTaskStatuses, RecAccess, TaskPriorities, apiDate } from '../recruitment.models';

const partyIcon: Record<string, string> = {
  Hr: 'badge', It: 'computer', Administration: 'chair', Finance: 'payments', Security: 'shield', HiringManager: 'supervisor_account', Employee: 'person',
};

// =====================================================================================
//  Plans (HR / recruitment team: all, managers: their new employees)
// =====================================================================================

@Component({
  selector: 'app-rec-onboarding-plans',
  template: `
    <app-page-header subtitleKey="recruitment.onboarding.subtitle"></app-page-header>
    <mat-card class="cardWithShadow ess-filter-card"><mat-card-content><div>
      <mat-form-field appearance="outline"><mat-label>{{ 'actions.search' | translate }}</mat-label>
        <input matInput [(ngModel)]="search" (keyup.enter)="pageIndex = 1; load()" /><mat-icon matSuffix>search</mat-icon></mat-form-field>
      <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.status' | translate }}</mat-label>
        <mat-select [(value)]="status" (selectionChange)="pageIndex = 1; load()">
          <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
          <mat-option *ngFor="let s of statuses" [value]="s">{{ 'recruitment.enums.planStatus.' + s | translate }}</mat-option>
        </mat-select></mat-form-field>
      <mat-slide-toggle color="primary" class="rec-toggle" [(ngModel)]="overdueOnly" (change)="pageIndex = 1; load()">{{ 'recruitment.onboarding.overdueOnly' | translate }}</mat-slide-toggle>
    </div></mat-card-content></mat-card>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-empty" *ngIf="!loading && !rows.length"><mat-icon>how_to_reg</mat-icon><p>{{ 'recruitment.onboarding.empty' | translate }}</p></div>
    <div class="rec-card-list">
      <mat-card class="cardWithShadow theme-card ess-card rec-plan-card" *ngFor="let p of rows">
        <mat-card-content>
          <div class="rec-lines-head">
            <a class="f-w-600 text-primary" [routerLink]="['/recruitment/onboarding', p.id]">{{ p.employeeName }}</a>
            <span class="ess-badge" [ngClass]="cls(p.status)">{{ 'recruitment.enums.planStatus.' + p.status | translate }}</span>
          </div>
          <div class="ess-sub">{{ p.jobTitle }} · {{ p.departmentCode }}<ng-container *ngIf="p.employeeNumber"> · {{ p.employeeNumber }}</ng-container></div>
          <div class="ess-sub">{{ 'recruitment.offers.joiningDate' | translate }} {{ (p.actualJoiningDate || p.joiningDate) | localizedDate: 'dd/MM/yyyy' }}
            <ng-container *ngIf="p.managerName"> · {{ p.managerName }}</ng-container></div>
          <div class="rec-plan-progress">
            <mat-progress-bar mode="determinate" [value]="p.progress" [color]="p.overdue ? 'warn' : 'primary'"></mat-progress-bar>
            <span class="f-w-600">{{ p.progress }}%</span>
          </div>
          <div class="ess-sub">{{ 'recruitment.onboarding.tasksDone' | translate: { done: p.tasksDone, total: p.tasksTotal } }}
            <span class="text-error f-w-600" *ngIf="p.overdue"> · {{ 'recruitment.onboarding.overdueN' | translate: { n: p.overdue } }}</span></div>
        </mat-card-content>
      </mat-card>
    </div>
    <mat-paginator *ngIf="total > pageSize" [length]="total" [pageSize]="pageSize" [pageIndex]="pageIndex - 1" [pageSizeOptions]="[12, 24, 48]" (page)="page($event)"></mat-paginator>`,
})
export class OnboardingPlansComponent implements OnInit {
  rows: OnboardingPlanListItem[] = [];
  statuses = ['InProgress', 'Completed', 'Cancelled'];
  status: string | null = 'InProgress';
  overdueOnly = false;
  search = '';
  pageIndex = 1;
  pageSize = 24;
  total = 0;
  loading = false;

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void { this.load(); }

  cls(s: string): string { return s === 'Completed' ? 'bg-light-success text-success' : s === 'Cancelled' ? 'bg-light text-muted' : 'bg-light-primary text-primary'; }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.onboardingPlans, [
      { key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }, { key: 'status', value: this.status },
      { key: 'overdueOnly', value: this.overdueOnly }, { key: 'search', value: this.search },
    ]).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.rows = res.data ?? [];
      this.total = res.dataPages?.total ?? this.rows.length;
    });
  }

  page(e: PageEvent): void { this.pageIndex = e.pageIndex + 1; this.pageSize = e.pageSize; this.load(); }
}

// =====================================================================================
//  Plan details
// =====================================================================================

@Component({
  selector: 'app-rec-onboarding-plan',
  template: `
    <a class="ess-back-link" routerLink="/recruitment/onboarding"><mat-icon>arrow_back</mat-icon>{{ 'recruitment.onboarding.back' | translate }}</a>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <ng-container *ngIf="p">
      <div class="ess-page-header">
        <div>
          <h2 class="ess-page-title">{{ 'recruitment.onboarding.planOf' | translate: { name: p.employeeName } }}
            <span class="ess-badge" [ngClass]="p.status === 'Completed' ? 'bg-light-success text-success' : p.status === 'Cancelled' ? 'bg-light text-muted' : 'bg-light-primary text-primary'">{{ 'recruitment.enums.planStatus.' + p.status | translate }}</span></h2>
          <div class="ess-page-subtitle">{{ p.jobTitle }} · {{ p.departmentCode }}<ng-container *ngIf="p.branchName"> · {{ p.branchName }}</ng-container>
            <ng-container *ngIf="p.employeeNumber"> · {{ p.employeeNumber }}</ng-container>
            · <a *ngIf="access?.isTeam" [routerLink]="['/recruitment/applications', p.applicationId]" [queryParams]="{ tab: 'hiring' }">{{ 'recruitment.onboarding.openHire' | translate }}</a></div>
        </div>
        <div class="ess-page-actions">
          <button mat-flat-button color="primary" *ngIf="p.canManage && !p.hrConfirmedAt" (click)="confirmJoining()"><mat-icon>event_available</mat-icon>{{ 'recruitment.onboarding.confirmJoining' | translate }}</button>
          <button mat-flat-button color="primary" *ngIf="p.canManagerConfirm" (click)="managerConfirm()"><mat-icon>verified_user</mat-icon>{{ 'recruitment.onboarding.managerConfirm' | translate }}</button>
          <button mat-stroked-button *ngIf="p.canManage" (click)="addTask()"><mat-icon>add_task</mat-icon>{{ 'recruitment.onboarding.addTask' | translate }}</button>
          <button mat-icon-button color="warn" *ngIf="p.canManage && access?.isHrAdmin" (click)="cancelPlan()" [matTooltip]="'actions.cancel' | translate"><mat-icon>block</mat-icon></button>
        </div>
      </div>

      <div class="rec-summary-strip">
        <div class="rec-summary-item"><span class="ess-sub">{{ 'recruitment.onboarding.progress' | translate }}</span><b>{{ p.progress }}%</b></div>
        <div class="rec-summary-item"><span class="ess-sub">{{ 'recruitment.offers.joiningDate' | translate }}</span><b>{{ p.joiningDate | localizedDate: 'dd/MM/yyyy' }}</b></div>
        <div class="rec-summary-item"><span class="ess-sub">{{ 'recruitment.onboarding.actualJoining' | translate }}</span><b>{{ (p.actualJoiningDate | localizedDate: 'dd/MM/yyyy') || '—' }}</b></div>
        <div class="rec-confirms">
          <span class="rec-confirm" [class.done]="p.employeeConfirmedAt"><mat-icon>{{ p.employeeConfirmedAt ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>{{ 'recruitment.onboarding.employee' | translate }}</span>
          <span class="rec-confirm" [class.done]="p.hrConfirmedAt" [matTooltip]="p.hrConfirmedByName || ''"><mat-icon>{{ p.hrConfirmedAt ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>HR</span>
          <span class="rec-confirm" [class.done]="p.managerConfirmedAt" [matTooltip]="p.managerConfirmedByName || ''"><mat-icon>{{ p.managerConfirmedAt ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>{{ 'recruitment.onboarding.manager' | translate }}</span>
        </div>
      </div>
      <div class="ess-note warning" *ngIf="p.status === 'InProgress' && p.missing.length"><mat-icon>rule</mat-icon>
        <div><b>{{ 'recruitment.onboarding.toClose' | translate }}</b><ul><li *ngFor="let m of p.missing">{{ m }}</li></ul></div></div>

      <div class="rec-form-layout">
        <div class="rec-form-main">
          <mat-card class="cardWithShadow theme-card ess-card" *ngFor="let g of groups">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>{{ icon(g.party) }}</mat-icon>{{ 'recruitment.enums.party.' + g.party | translate }}</div>
              <div class="rec-task" *ngFor="let t of g.tasks" [class.overdue]="t.isOverdue" [attr.data-status]="t.status">
                <div class="rec-lines-head">
                  <div class="rec-grow">
                    <span class="f-w-600">{{ ar && t.nameAr ? t.nameAr : t.name }}</span>
                    <span class="ess-chip" *ngIf="!t.isMandatory">{{ 'recruitment.onboarding.optional' | translate }}</span>
                    <span class="ess-chip" *ngIf="t.priority === 'High'">{{ 'recruitment.enums.priority.High' | translate }}</span>
                    <span class="ess-chip muted" *ngIf="t.category && t.category !== 'General'">{{ 'recruitment.enums.taskCategory.' + t.category | translate }}</span>
                    <div class="ess-sub">{{ t.assigneeName || ('recruitment.onboarding.unassigned' | translate) }} · {{ 'recruitment.onboarding.due' | translate }} {{ t.dueDate | localizedDate: 'dd/MM/yyyy' }}
                      <span class="text-error f-w-600" *ngIf="t.isOverdue"> · {{ 'recruitment.onboarding.late' | translate }}</span>
                      <ng-container *ngIf="t.completedAt"> · {{ t.completedByName }} {{ t.completedAt | localizedDate: 'dd/MM/yyyy' }}</ng-container></div>
                    <div class="ess-sub rec-pre" *ngIf="t.comment">{{ t.comment }}</div>
                  </div>
                  <span class="ess-badge" [ngClass]="taskCls(t.status)">{{ 'recruitment.enums.taskStatus.' + t.status | translate }}</span>
                  <button mat-icon-button *ngIf="t.canUpdate && p.status === 'InProgress'" (click)="update(t)" [matTooltip]="'recruitment.onboarding.update' | translate"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button *ngIf="p.canManage" (click)="reassign(t)" [matTooltip]="'recruitment.onboarding.reassign' | translate"><mat-icon>person_add_alt</mat-icon></button>
                </div>
                <app-rec-files entity="OnboardingTask" [entityId]="t.id" [files]="t.files" [canUpload]="t.canUpdate && p.status === 'InProgress'" [categories]="['OnboardingAttachment', 'Other']" (changed)="load()"></app-rec-files>
              </div>
            </mat-card-content>
          </mat-card>
        </div>
        <div class="rec-form-side">
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>history</mat-icon>{{ 'recruitment.common.history' | translate }}</div>
              <app-rec-timeline [items]="p.history" kind="status"></app-rec-timeline>
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </ng-container>`,
})
export class OnboardingPlanComponent extends BaseService implements OnInit {
  id = 0;
  p?: OnboardingPlan;
  access?: RecAccess;
  groups: { party: string; tasks: OnboardingTask[] }[] = [];
  loading = false;

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog, private rec: RecruitmentAccessService, private translate: TranslateService) {
    super(injector);
  }

  get ar(): boolean { return this.translate.currentLang === 'ar'; }
  icon(p: string): string { return partyIcon[p] ?? 'task'; }
  taskCls(s: string): string {
    return s === 'Completed' ? 'bg-light-success text-success' : s === 'Rejected' ? 'bg-light text-muted' : s === 'OnHold' ? 'bg-light-warning text-warning' : s === 'InProgress' ? 'bg-light-primary text-primary' : 'bg-light text-muted';
  }

  ngOnInit(): void {
    this.rec.access().subscribe((a) => (this.access = a));
    this.activatedRoute.paramMap.subscribe((pm) => { this.id = +(pm.get('id') ?? 0); this.load(); });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.onboardingPlan(this.id)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) { this.router.navigate(['/recruitment/onboarding']); return; }
      this.p = res.data;
      this.groups = OnboardingParties.map((party) => ({ party, tasks: this.p!.tasks.filter((t) => t.party === party) })).filter((g) => g.tasks.length);
    });
  }

  update(t: OnboardingTask): void {
    this.dialog.open(TaskUpdateDialogComponent, { width: '480px', maxWidth: '95vw', data: t }).afterClosed().subscribe((ok) => ok && this.load());
  }

  reassign(t: OnboardingTask): void {
    this.dialog.open(ReassignDialogComponent, { width: '440px', maxWidth: '95vw', data: t }).afterClosed().subscribe((userId) => {
      if (!userId) return;
      this.http.POST(RecruitmentController.reassignOnboardingTask(t.id, userId)).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.onboarding.reassigned')) this.load();
      });
    });
  }

  addTask(): void {
    this.dialog.open(AddTaskDialogComponent, { width: '600px', maxWidth: '95vw', data: { planId: this.id } }).afterClosed().subscribe((ok) => ok && this.load());
  }

  confirmJoining(): void {
    this.dialog.open(RecReasonDialogComponent, {
      width: '440px', maxWidth: '95vw', data: { titleKey: 'recruitment.onboarding.confirmJoining', dateLabelKey: 'recruitment.onboarding.actualJoining', pastDate: true, required: false, messageKey: 'recruitment.onboarding.confirmJoiningHint' },
    }).afterClosed().subscribe((r) => {
      if (!r?.date) return;
      this.http.POST(RecruitmentController.onboardingAction('confirmJoining', this.id), { actualJoiningDate: r.date }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.onboarding.joiningConfirmed')) this.load();
      });
    });
  }

  async managerConfirm(): Promise<void> {
    if (!(await this.alert.confirm('recruitment.onboarding.confirmManager', { name: this.p?.employeeName ?? '' }))) return;
    this.http.POST(RecruitmentController.onboardingAction('managerConfirm', this.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.onboarding.confirmed')) this.load();
    });
  }

  cancelPlan(): void {
    this.dialog.open(RecReasonDialogComponent, { width: '480px', maxWidth: '95vw', data: { titleKey: 'recruitment.onboarding.cancelTitle', danger: true } }).afterClosed().subscribe((r) => {
      if (!r) return;
      this.http.POST(RecruitmentController.onboardingAction('cancel', this.id), { reason: r.reason }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.onboarding.cancelled')) this.load();
      });
    });
  }
}

// =====================================================================================
//  My onboarding tasks (any employee: IT, finance, the direct manager...)
// =====================================================================================

@Component({
  selector: 'app-rec-my-onboarding-tasks',
  template: `
    <app-page-header subtitleKey="recruitment.onboarding.mySubtitle"></app-page-header>
    <mat-button-toggle-group [value]="filter" (change)="filter = $event.value; load()" class="m-b-16">
      <mat-button-toggle value="open">{{ 'recruitment.onboarding.tabs.open' | translate }}</mat-button-toggle>
      <mat-button-toggle value="overdue">{{ 'recruitment.onboarding.tabs.overdue' | translate }}</mat-button-toggle>
      <mat-button-toggle value="all">{{ 'recruitment.onboarding.tabs.all' | translate }}</mat-button-toggle>
    </mat-button-toggle-group>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-empty" *ngIf="!loading && !rows.length"><mat-icon>task_alt</mat-icon><p>{{ 'recruitment.onboarding.noTasks' | translate }}</p></div>
    <div class="rec-card-list">
      <mat-card class="cardWithShadow theme-card ess-card rec-task-card" *ngFor="let t of rows" [class.overdue]="t.isOverdue">
        <mat-card-content>
          <div class="rec-lines-head">
            <span class="f-w-600">{{ ar && t.nameAr ? t.nameAr : t.name }}</span>
            <span class="ess-badge" [ngClass]="t.status === 'Completed' ? 'bg-light-success text-success' : t.isOverdue ? 'bg-light-error text-error' : 'bg-light-primary text-primary'">
              {{ (t.isOverdue && t.status !== 'Completed' ? 'recruitment.onboarding.late' : 'recruitment.enums.taskStatus.' + t.status) | translate }}</span>
          </div>
          <div class="ess-sub"><mat-icon class="rec-inline-icon">person</mat-icon>{{ t.employeeName }} · {{ t.jobTitle }}</div>
          <div class="ess-sub">{{ 'recruitment.onboarding.due' | translate }} <b>{{ t.dueDate | localizedDate: 'dd/MM/yyyy' }}</b> · {{ 'recruitment.offers.joiningDate' | translate }} {{ t.joiningDate | localizedDate: 'dd/MM/yyyy' }}</div>
          <div class="ess-sub rec-pre" *ngIf="t.description">{{ t.description }}</div>
          <div class="ess-actions m-t-8">
            <button mat-flat-button color="primary" *ngIf="t.canUpdate && t.status !== 'Completed'" (click)="done(t)"><mat-icon>check</mat-icon>{{ 'recruitment.onboarding.markDone' | translate }}</button>
            <button mat-stroked-button *ngIf="t.canUpdate" (click)="update(t)"><mat-icon>edit</mat-icon>{{ 'recruitment.onboarding.update' | translate }}</button>
            <a mat-button color="primary" [routerLink]="['/recruitment/onboarding', t.planId]">{{ 'recruitment.onboarding.openPlan' | translate }}</a>
          </div>
        </mat-card-content>
      </mat-card>
    </div>`,
})
export class MyOnboardingTasksComponent implements OnInit {
  rows: OnboardingTask[] = [];
  filter = 'open';
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private translate: TranslateService) {}

  get ar(): boolean { return this.translate.currentLang === 'ar'; }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.myOnboardingTasks, [{ key: 'filter', value: this.filter }]).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.rows = res.data ?? [];
    });
  }

  done(t: OnboardingTask): void {
    this.http.POST(RecruitmentController.updateOnboardingTask(t.id), { status: 'Completed' }).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.onboarding.taskDone')) this.load();
    });
  }

  update(t: OnboardingTask): void {
    this.dialog.open(TaskUpdateDialogComponent, { width: '480px', maxWidth: '95vw', data: t }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

// =====================================================================================
//  Dialogs
// =====================================================================================

@Component({
  selector: 'app-rec-task-update-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.name }}</h2>
    <mat-dialog-content>
      <mat-button-toggle-group [value]="status" (change)="status = $event.value" class="rec-wrap-toggle m-b-16">
        <mat-button-toggle *ngFor="let s of statuses" [value]="s">{{ 'recruitment.enums.taskStatus.' + s | translate }}</mat-button-toggle>
      </mat-button-toggle-group>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'recruitment.onboarding.comment' | translate }}</mat-label>
        <textarea matInput rows="3" maxlength="2000" [(ngModel)]="comment" [required]="needsComment"></textarea>
        <mat-hint *ngIf="needsComment">{{ 'recruitment.onboarding.commentRequired' | translate }}</mat-hint>
      </mat-form-field>
      <div class="ess-note error" *ngIf="error"><mat-icon>error</mat-icon>{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="saving || (needsComment && !comment.trim())" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class TaskUpdateDialogComponent {
  statuses = OnboardingTaskStatuses;
  status: string;
  comment: string;
  saving = false;
  error = '';

  constructor(@Inject(MAT_DIALOG_DATA) public data: OnboardingTask, private ref: MatDialogRef<TaskUpdateDialogComponent>, private http: HttpService, private alert: AlertService) {
    this.status = data.status === 'NotStarted' ? 'InProgress' : data.status;
    this.comment = data.comment ?? '';
  }

  get needsComment(): boolean { return this.status === 'OnHold' || this.status === 'Rejected'; }

  save(): void {
    this.saving = true;
    this.http.POST(RecruitmentController.updateOnboardingTask(this.data.id), { status: this.status, comment: this.comment }).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) { this.error = res.message; return; }
      this.alert.success(res.data?.planCompleted ? 'recruitment.onboarding.planCompleted' : 'shared.savedSuccessfully');
      this.ref.close(true);
    });
  }
}

@Component({
  selector: 'app-rec-reassign-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'recruitment.onboarding.reassign' | translate }} · {{ data.name }}</h2>
    <mat-dialog-content><app-rec-user-picker [(ngModel)]="userId" [initialName]="data.assigneeName" label="recruitment.onboarding.assignee"></app-rec-user-picker></mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!userId || userId === data.assigneeId" (click)="ref.close(userId)">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class ReassignDialogComponent {
  userId: number | null;
  constructor(@Inject(MAT_DIALOG_DATA) public data: OnboardingTask, public ref: MatDialogRef<ReassignDialogComponent>) {
    this.userId = data.assigneeId ?? null;
  }
}

@Component({
  selector: 'app-rec-add-task-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'recruitment.onboarding.addTask' | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.name' | translate }}</mat-label><input matInput [(ngModel)]="m.name" maxlength="200" required /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.setup.nameAr' | translate }}</mat-label><input matInput [(ngModel)]="m.nameAr" maxlength="200" dir="rtl" /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.party' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.party"><mat-option *ngFor="let p of parties" [value]="p">{{ 'recruitment.enums.party.' + p | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.category' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.category"><mat-option *ngFor="let c of categories" [value]="c">{{ 'recruitment.enums.taskCategory.' + c | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.priority' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.priority"><mat-option *ngFor="let p of priorities" [value]="p">{{ 'recruitment.enums.priority.' + p | translate }}</mat-option></mat-select></mat-form-field>
        <app-rec-user-picker [(ngModel)]="m.assigneeId" label="recruitment.onboarding.assignee"></app-rec-user-picker>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.due' | translate }}</mat-label>
          <input matInput [matDatepicker]="dp" [(ngModel)]="due" required /><mat-datepicker-toggle matSuffix [for]="dp"></mat-datepicker-toggle><mat-datepicker #dp></mat-datepicker></mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.setup.description' | translate }}</mat-label><textarea matInput rows="2" maxlength="1000" [(ngModel)]="m.description"></textarea></mat-form-field>
      </div>
      <mat-checkbox color="primary" [(ngModel)]="m.isMandatory">{{ 'recruitment.onboarding.mandatory' | translate }}</mat-checkbox>
      <div class="ess-note error m-t-8" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.name.trim() || !due" (click)="save()">{{ 'actions.add' | translate }}</button>
    </mat-dialog-actions>`,
})
export class AddTaskDialogComponent {
  parties = OnboardingParties;
  categories = OnboardingCategories;
  priorities = TaskPriorities;
  due: Date | null = null;
  errors: string[] = [];
  m: any = { name: '', party: 'Hr', category: 'General', priority: 'Normal', isMandatory: true, assigneeId: null };

  constructor(@Inject(MAT_DIALOG_DATA) public data: { planId: number }, private ref: MatDialogRef<AddTaskDialogComponent>, private http: HttpService, private alert: AlertService) {}

  save(): void {
    this.http.POST(RecruitmentController.addOnboardingTask, { ...this.m, planId: this.data.planId, dueDate: apiDate(this.due) }).subscribe((res) => {
      if (!res.isSuccess) { this.errors = errorsOf(res); return; }
      this.alert.success('shared.savedSuccessfully');
      this.ref.close(true);
    });
  }
}
