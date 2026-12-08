import { Component, EventEmitter, Inject, Injector, Input, OnChanges, OnInit, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import { RecruitmentController, apiLink } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent } from '../common/recruitment-common';
import {
  EvaluationCriteria, EvaluationForm, Interview, InterviewListItem, InterviewModes, InterviewRecommendations, InterviewTypes,
  PanelMember, PanelRoles, googleCalendarUrl, toUtcIso, toneCls,
} from '../recruitment.models';

const pad = (n: number) => String(n).padStart(2, '0');

/** Tone of an interview recommendation / score (badges). */
export function recTone(r?: string | null): string {
  return r === 'StronglyRecommended' || r === 'Recommended' ? 'success' : r === 'Hold' ? 'warning' : r === 'NotRecommended' ? 'error' : 'muted';
}

// =====================================================================================
//  Interviews of one application (application details tab)
// =====================================================================================

@Component({
  selector: 'app-rec-interviews-panel',
  template: `
    <div class="rec-lines-head">
      <div class="ess-sub">{{ 'recruitment.interviews.panelHint' | translate }}</div>
      <button mat-flat-button color="primary" *ngIf="canManage" (click)="schedule()"><mat-icon>event</mat-icon>{{ 'recruitment.interviews.schedule' | translate }}</button>
    </div>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-empty small" *ngIf="!loading && !items.length"><mat-icon>event_busy</mat-icon><p>{{ 'recruitment.interviews.none' | translate }}</p></div>

    <div class="rec-interview" *ngFor="let i of items" [ngClass]="'st-' + i.status">
      <div class="rec-interview-date">
        <span class="d">{{ i.scheduledAt | localizedDate: 'dd' }}</span>
        <span class="m">{{ i.scheduledAt | localizedDate: 'MMM yyyy' }}</span>
        <span class="t">{{ i.scheduledAt | localizedDate: 'HH:mm' }}</span>
      </div>
      <div class="rec-interview-body">
        <div class="rec-lines-head">
          <div>
            <span class="f-w-600">{{ 'recruitment.interviews.round' | translate: { n: i.round } }} · {{ 'recruitment.enums.interviewType.' + i.type | translate }}</span>
            <app-status-badge [status]="i.status"></app-status-badge>
            <div class="ess-sub">
              <mat-icon class="rec-inline-icon">{{ modeIcon(i.mode) }}</mat-icon>{{ 'recruitment.enums.interviewMode.' + i.mode | translate }}
              · {{ i.durationMinutes }} {{ 'recruitment.interviews.minutes' | translate }}
              <ng-container *ngIf="i.location"> · {{ i.location }}</ng-container>
              <ng-container *ngIf="i.rescheduleCount"> · {{ 'recruitment.interviews.rescheduled' | translate: { n: i.rescheduleCount } }}</ng-container>
            </div>
          </div>
          <div class="ess-actions">
            <a mat-icon-button *ngIf="i.meetingUrl && i.status === 'Scheduled'" [href]="i.meetingUrl" target="_blank" rel="noopener" [matTooltip]="'recruitment.interviews.join' | translate"><mat-icon>videocam</mat-icon></a>
            <a mat-icon-button *ngIf="link(i.icsUrl) && i.status === 'Scheduled'" [href]="link(i.icsUrl)" [matTooltip]="'recruitment.interviews.addToCalendar' | translate"><mat-icon>calendar_month</mat-icon></a>
            <a mat-stroked-button color="primary" *ngIf="i.canEvaluate" [routerLink]="['/recruitment/interviews', i.id, 'evaluate']">
              <mat-icon>rate_review</mat-icon>{{ 'recruitment.interviews.myEvaluation' | translate }}</a>
            <ng-container *ngIf="canManage && i.canManage">
              <button mat-icon-button [matMenuTriggerFor]="m" [attr.aria-label]="'actions.more' | translate"><mat-icon>more_vert</mat-icon></button>
              <mat-menu #m="matMenu">
                <ng-container *ngIf="i.status === 'Scheduled'">
                  <button mat-menu-item (click)="schedule(i)"><mat-icon>update</mat-icon>{{ 'recruitment.interviews.reschedule' | translate }}</button>
                  <button mat-menu-item [disabled]="!started(i)" (click)="status(i, 'Completed')"><mat-icon>task_alt</mat-icon>{{ 'recruitment.interviews.markCompleted' | translate }}</button>
                  <button mat-menu-item [disabled]="!started(i)" (click)="status(i, 'NoShow')"><mat-icon>person_off</mat-icon>{{ 'recruitment.interviews.markNoShow' | translate }}</button>
                  <button mat-menu-item (click)="status(i, 'Cancelled')"><mat-icon>event_busy</mat-icon>{{ 'recruitment.interviews.cancel' | translate }}</button>
                </ng-container>
                <button mat-menu-item *ngIf="i.submittedEvaluations < i.requiredEvaluations && i.status !== 'Cancelled'" (click)="remind(i)">
                  <mat-icon>notifications_active</mat-icon>{{ 'recruitment.interviews.remind' | translate }}</button>
              </mat-menu>
            </ng-container>
          </div>
        </div>
        <div class="ess-note error" *ngIf="i.statusReason && i.status !== 'Completed'"><mat-icon>info</mat-icon>{{ i.statusReason }}</div>

        <div class="rec-panel-list">
          <span class="ess-chip" *ngFor="let p of i.panel" [class.rec-chip-done]="evaluated(i, p.userId)">
            <mat-icon>{{ evaluated(i, p.userId) ? 'check_circle' : p.evaluationRequired ? 'pending' : 'visibility' }}</mat-icon>
            {{ p.name }} · {{ 'recruitment.enums.panelRole.' + p.role | translate }}
          </span>
        </div>

        <div class="rec-eval-summary" *ngIf="i.evaluations.length">
          <div class="ess-sub">{{ 'recruitment.interviews.evaluations' | translate }} {{ i.submittedEvaluations }}/{{ i.requiredEvaluations }}
            <ng-container *ngIf="i.averageScore"> · {{ 'recruitment.interviews.average' | translate }} <b>{{ i.averageScore | number: '1.1-2' }}</b>/5</ng-container></div>
          <table class="rec-mini-table">
            <thead><tr><th>{{ 'recruitment.interviews.evaluator' | translate }}</th>
              <th class="ess-num" *ngFor="let c of criteria">{{ 'recruitment.interviews.criteria.' + c | translate }}</th>
              <th class="ess-num">{{ 'recruitment.interviews.average' | translate }}</th><th>{{ 'recruitment.interviews.recommendation' | translate }}</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let e of i.evaluations">
                <td>{{ e.evaluatorName }} <mat-icon class="rec-inline-icon" *ngIf="e.editedByAdmin" [matTooltip]="'recruitment.interviews.editedByHr' | translate">edit_note</mat-icon></td>
                <td class="ess-num" *ngFor="let c of criteria">{{ $any(e)[c] ?? '—' }}</td>
                <td class="ess-num f-w-600">{{ (e.averageScore | number: '1.1-2') || '—' }}</td>
                <td><span class="ess-badge" [ngClass]="cls(tone(e.recommendation))" *ngIf="e.recommendation">{{ 'recruitment.enums.interviewRec.' + e.recommendation | translate }}</span></td>
                <td><a mat-icon-button *ngIf="isHr" [routerLink]="['/recruitment/interviews', i.id, 'evaluate']" [queryParams]="{ evaluator: e.evaluatorId }" [matTooltip]="'actions.view' | translate"><mat-icon>open_in_new</mat-icon></a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>`,
})
export class InterviewsPanelComponent implements OnChanges {
  @Input() applicationId!: number;
  @Input() canManage = false;
  @Input() isHr = false;
  @Output() changed = new EventEmitter<void>();

  items: Interview[] = [];
  loading = false;
  criteria = EvaluationCriteria;
  tone = recTone;
  cls = toneCls;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnChanges(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.applicationInterviews(this.applicationId)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.items = res.data ?? [];
    });
  }

  link = apiLink;
  modeIcon(m: string): string { return m === 'Online' ? 'videocam' : m === 'Phone' ? 'call' : 'apartment'; }
  started(i: InterviewListItem): boolean { return new Date(i.scheduledAt).getTime() <= Date.now(); }
  evaluated(i: Interview, userId: number): boolean { return i.evaluations.some((e) => e.evaluatorId === userId && e.status === 'Submitted'); }

  schedule(i?: Interview): void {
    this.dialog.open(ScheduleInterviewDialogComponent, { width: '760px', maxWidth: '96vw', data: { applicationId: this.applicationId, interview: i ?? null, round: this.items.length + 1 } })
      .afterClosed().subscribe((ok) => { if (ok) { this.load(); this.changed.emit(); } });
  }

  status(i: Interview, status: string): void {
    this.dialog.open(RecReasonDialogComponent, {
      width: '480px', maxWidth: '95vw',
      data: { titleKey: 'recruitment.interviews.statusTitle.' + status, messageKey: status === 'Cancelled' ? 'recruitment.interviews.cancelNote' : undefined, danger: status !== 'Completed', required: status !== 'Completed' },
    }).afterClosed().subscribe((r) => {
      if (!r) return;
      this.http.POST(RecruitmentController.interviewStatus(i.id), { status, reason: r.reason }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.interviews.statusChanged')) { this.load(); this.changed.emit(); }
      });
    });
  }

  remind(i: Interview): void {
    this.http.POST(RecruitmentController.remindEvaluators(i.id)).subscribe((res) => this.alert.fromResponse(res, 'recruitment.interviews.reminded'));
  }
}

// =====================================================================================
//  Schedule / reschedule
// =====================================================================================

export interface ScheduleDialogData { applicationId: number; interview: Interview | null; round: number; }

@Component({
  selector: 'app-rec-schedule-interview-dialog',
  template: `
    <h2 mat-dialog-title>{{ (m.id ? 'recruitment.interviews.reschedule' : 'recruitment.interviews.schedule') | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.interviews.type' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.type" [disabled]="!!m.id">
            <mat-option *ngFor="let t of types" [value]="t">{{ 'recruitment.enums.interviewType.' + t | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.interviews.mode' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.mode">
            <mat-option *ngFor="let t of modes" [value]="t">{{ 'recruitment.enums.interviewMode.' + t | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.interviews.date' | translate }}</mat-label>
          <input matInput [matDatepicker]="dp" [(ngModel)]="date" [min]="today" required />
          <mat-datepicker-toggle matSuffix [for]="dp"></mat-datepicker-toggle>
          <mat-datepicker #dp></mat-datepicker>
        </mat-form-field>
        <div class="rec-pair">
          <mat-form-field appearance="outline">
            <mat-label>{{ 'recruitment.interviews.time' | translate }}</mat-label>
            <input matInput type="time" [(ngModel)]="time" required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'recruitment.interviews.duration' | translate }}</mat-label>
            <input matInput type="number" min="10" max="480" step="5" [(ngModel)]="m.durationMinutes" required />
            <span matTextSuffix>{{ 'recruitment.interviews.minutes' | translate }}</span>
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline" class="ess-span-all" *ngIf="m.mode === 'Online'">
          <mat-label>{{ 'recruitment.interviews.meetingUrl' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.meetingUrl" maxlength="500" placeholder="https://" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all" *ngIf="m.mode !== 'Online'">
          <mat-label>{{ (m.mode === 'Phone' ? 'recruitment.interviews.phoneNote' : 'recruitment.interviews.location') | translate }}</mat-label>
          <input matInput [(ngModel)]="m.location" maxlength="300" [required]="m.mode === 'InPerson'" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'recruitment.interviews.candidateNotes' | translate }}</mat-label>
          <textarea matInput rows="2" maxlength="1000" [(ngModel)]="m.candidateNotes"></textarea>
          <mat-hint>{{ 'recruitment.interviews.candidateNotesHint' | translate }}</mat-hint>
        </mat-form-field>
      </div>

      <div class="f-w-600 m-t-12 m-b-8">{{ 'recruitment.interviews.panel' | translate }} *</div>
      <div class="rec-panel-edit" *ngFor="let p of m.panel; let i = index">
        <app-rec-user-picker class="rec-grow" [(ngModel)]="p.userId" [initialName]="p.name" label="recruitment.interviews.member"></app-rec-user-picker>
        <mat-form-field appearance="outline" class="rec-role">
          <mat-label>{{ 'recruitment.interviews.role' | translate }}</mat-label>
          <mat-select [(ngModel)]="p.role" (selectionChange)="p.evaluationRequired = p.role !== 'Observer'">
            <mat-option *ngFor="let r of roles" [value]="r">{{ 'recruitment.enums.panelRole.' + r | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-checkbox color="primary" [(ngModel)]="p.evaluationRequired">{{ 'recruitment.interviews.mustEvaluate' | translate }}</mat-checkbox>
        <button mat-icon-button color="warn" (click)="m.panel.splice(i, 1)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
      </div>
      <button mat-stroked-button color="primary" (click)="addMember()"><mat-icon>person_add</mat-icon>{{ 'recruitment.interviews.addMember' | translate }}</button>

      <mat-form-field appearance="outline" class="w-100 m-t-16" *ngIf="m.id">
        <mat-label>{{ 'recruitment.interviews.rescheduleReason' | translate }}</mat-label>
        <textarea matInput rows="2" maxlength="1000" [(ngModel)]="m.reason" required></textarea>
      </mat-form-field>
      <mat-checkbox color="primary" class="m-t-8" [(ngModel)]="m.notifyCandidate">{{ 'recruitment.interviews.notifyCandidate' | translate }}</mat-checkbox>
      <div class="ess-note m-t-8"><mat-icon>schedule</mat-icon>{{ 'recruitment.interviews.timeZoneNote' | translate: { tz: tz } }}</div>
      <div class="ess-note error m-t-12" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="saving || !valid" (click)="save()"><mat-icon>send</mat-icon>{{ 'recruitment.interviews.saveAndInvite' | translate }}</button>
    </mat-dialog-actions>`,
})
export class ScheduleInterviewDialogComponent {
  types = InterviewTypes;
  modes = InterviewModes;
  roles = PanelRoles;
  today = new Date();
  tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  date: Date | null = null;
  time = '10:00';
  saving = false;
  errors: string[] = [];
  m: {
    id: number; applicationId: number; type: string; mode: string; durationMinutes: number; location?: string; meetingUrl?: string;
    candidateNotes?: string; panel: PanelMember[]; reason?: string; notifyCandidate: boolean;
  };

  constructor(@Inject(MAT_DIALOG_DATA) data: ScheduleDialogData, private ref: MatDialogRef<ScheduleInterviewDialogComponent>, private http: HttpService, private alert: AlertService) {
    const i = data.interview;
    this.m = {
      id: i?.id ?? 0, applicationId: data.applicationId, type: i?.type ?? (data.round === 1 ? 'Hr' : 'Technical'), mode: i?.mode ?? 'InPerson',
      durationMinutes: i?.durationMinutes ?? 60, location: i?.location, meetingUrl: i?.meetingUrl, candidateNotes: i?.candidateNotes,
      panel: i ? i.panel.map((p) => ({ ...p })) : [], notifyCandidate: true,
    };
    if (i) {
      const d = new Date(i.scheduledAt);
      this.date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      this.time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    if (!this.m.panel.length) this.addMember();
  }

  addMember(): void {
    this.m.panel.push({ userId: 0, role: this.m.panel.length ? 'Member' : 'Lead', evaluationRequired: true } as PanelMember);
  }

  get members(): PanelMember[] { return this.m.panel.filter((p) => p.userId); }

  get valid(): boolean {
    return !!this.date && !!this.time && this.m.durationMinutes >= 10 && this.m.durationMinutes <= 480 && this.members.length > 0
      && (this.m.mode !== 'Online' || /^https?:\/\/\S+$/i.test(this.m.meetingUrl ?? ''))
      && (this.m.mode !== 'InPerson' || !!this.m.location?.trim())
      && (!this.m.id || !!this.m.reason?.trim());
  }

  save(): void {
    this.errors = [];
    const at = toUtcIso(this.date, this.time);
    if (!at || new Date(at).getTime() <= Date.now()) { this.errors = ['recruitment.interviews.futureOnly']; return; }
    const ids = this.members.map((p) => p.userId);
    if (new Set(ids).size !== ids.length) { this.errors = ['recruitment.interviews.duplicateMember']; return; }
    this.saving = true;
    this.http.POST(RecruitmentController.scheduleInterview, { ...this.m, scheduledAt: at, panel: this.members }).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) { this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])]; return; }
      this.alert.success(this.m.id ? 'recruitment.interviews.rescheduledOk' : 'recruitment.interviews.scheduledOk');
      this.ref.close(true);
    });
  }
}

// =====================================================================================
//  My interviews (every employee who sits on a panel)
// =====================================================================================

@Component({
  selector: 'app-rec-my-interviews',
  template: `
    <app-page-header subtitleKey="recruitment.interviews.mySubtitle"></app-page-header>
    <mat-button-toggle-group [value]="filter" (change)="filter = $event.value; load()" class="m-b-16">
      <mat-button-toggle value="upcoming">{{ 'recruitment.interviews.tabs.upcoming' | translate }}</mat-button-toggle>
      <mat-button-toggle value="toevaluate">{{ 'recruitment.interviews.tabs.toEvaluate' | translate }}
        <span class="ess-count" *ngIf="pending">{{ pending }}</span></mat-button-toggle>
      <mat-button-toggle value="all">{{ 'recruitment.interviews.tabs.all' | translate }}</mat-button-toggle>
    </mat-button-toggle-group>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-empty" *ngIf="!loading && !rows.length"><mat-icon>event_available</mat-icon><p>{{ 'recruitment.interviews.noneMine' | translate }}</p></div>

    <div class="rec-card-list">
      <mat-card class="cardWithShadow theme-card ess-card rec-interview-card" *ngFor="let i of rows">
        <mat-card-content>
          <div class="rec-interview">
            <div class="rec-interview-date">
              <span class="d">{{ i.scheduledAt | localizedDate: 'dd' }}</span>
              <span class="m">{{ i.scheduledAt | localizedDate: 'MMM yyyy' }}</span>
              <span class="t">{{ i.scheduledAt | localizedDate: 'HH:mm' }}</span>
            </div>
            <div class="rec-interview-body">
              <div class="f-w-600">{{ i.candidateName }} <app-status-badge [status]="i.status"></app-status-badge></div>
              <div class="ess-sub">{{ i.jobTitle }} · {{ 'recruitment.enums.interviewType.' + i.type | translate }} · {{ 'recruitment.enums.interviewMode.' + i.mode | translate }}
                · {{ i.durationMinutes }} {{ 'recruitment.interviews.minutes' | translate }}<ng-container *ngIf="i.location"> · {{ i.location }}</ng-container></div>
              <div class="ess-sub" *ngIf="i.myRole">{{ 'recruitment.interviews.myRole' | translate }}: {{ 'recruitment.enums.panelRole.' + i.myRole | translate }}
                <ng-container *ngIf="i.myEvaluationStatus"> · {{ 'recruitment.interviews.myEvaluation' | translate }}: {{ 'recruitment.enums.evaluationStatus.' + i.myEvaluationStatus | translate }}</ng-container></div>
              <div class="ess-actions m-t-8">
                <a mat-stroked-button *ngIf="i.meetingUrl && i.status === 'Scheduled'" [href]="i.meetingUrl" target="_blank" rel="noopener"><mat-icon>videocam</mat-icon>{{ 'recruitment.interviews.join' | translate }}</a>
                <a mat-stroked-button *ngIf="i.status === 'Scheduled'" [href]="google(i)" target="_blank" rel="noopener"><mat-icon>calendar_month</mat-icon>{{ 'recruitment.interviews.googleCalendar' | translate }}</a>
                <a mat-flat-button color="primary" *ngIf="i.myRole && i.status !== 'Cancelled'" [routerLink]="['/recruitment/interviews', i.id, 'evaluate']">
                  <mat-icon>rate_review</mat-icon>{{ (i.myEvaluationStatus === 'Submitted' ? 'recruitment.interviews.viewEvaluation' : 'recruitment.interviews.evaluate') | translate }}</a>
              </div>
            </div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>`,
})
export class MyInterviewsComponent implements OnInit {
  rows: InterviewListItem[] = [];
  filter = 'upcoming';
  pending = 0;
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private translate: TranslateService) {}

  ngOnInit(): void {
    this.load();
    this.http.GET(RecruitmentController.myInterviews, [{ key: 'filter', value: 'toevaluate' }]).subscribe((res) => (this.pending = res.isSuccess ? (res.data ?? []).length : 0));
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.myInterviews, [{ key: 'filter', value: this.filter }]).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.rows = res.data ?? [];
      if (this.filter === 'toevaluate') this.pending = this.rows.length;
    });
  }

  google(i: InterviewListItem): string {
    const title = `${this.translate.instant('recruitment.interviews.calendarTitle')}: ${i.candidateName ?? ''} (${i.jobTitle ?? ''})`;
    return googleCalendarUrl(title, i.scheduledAt, i.durationMinutes, i.meetingUrl || i.location || '');
  }
}

// =====================================================================================
//  Evaluation form (BR-08: all criteria + recommendation before submit)
// =====================================================================================

@Component({
  selector: 'app-rec-evaluation-form',
  template: `
    <a class="ess-back-link" routerLink="/recruitment/my-interviews"><mat-icon>arrow_back</mat-icon>{{ 'recruitment.interviews.backToMine' | translate }}</a>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <ng-container *ngIf="f">
      <div class="ess-page-header">
        <div>
          <h2 class="ess-page-title">{{ 'recruitment.interviews.evaluationOf' | translate: { name: f.candidate?.fullName || f.interview.candidateName } }}</h2>
          <div class="ess-page-subtitle">{{ f.interview.jobTitle }} · {{ 'recruitment.interviews.round' | translate: { n: f.interview.round } }}
            · {{ 'recruitment.enums.interviewType.' + f.interview.type | translate }} · {{ f.interview.scheduledAt | localizedDate: 'dd/MM/yyyy HH:mm' }}</div>
        </div>
        <div class="ess-page-actions"><app-status-badge [status]="f.evaluation.status || 'Draft'"></app-status-badge></div>
      </div>
      <div class="ess-note" *ngIf="f.evaluation.evaluatorName && editingOther"><mat-icon>admin_panel_settings</mat-icon>{{ 'recruitment.interviews.hrEditing' | translate: { name: f.evaluation.evaluatorName } }}</div>
      <div class="ess-note warning" *ngIf="!started && !f.readOnly"><mat-icon>schedule</mat-icon>{{ 'recruitment.interviews.notStartedYet' | translate }}</div>
      <div class="ess-note" *ngIf="f.readOnly"><mat-icon>lock</mat-icon>{{ 'recruitment.interviews.readOnly' | translate }}</div>

      <div class="rec-form-layout">
        <div class="rec-form-main">
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="rec-lines-head">
                <div class="ess-card-title"><mat-icon>rate_review</mat-icon>{{ 'recruitment.interviews.scores' | translate }}</div>
                <div class="rec-score-big" [ngClass]="avg >= 3.5 ? 'good' : avg >= 2.5 ? 'mid' : 'low'" *ngIf="avg">{{ avg | number: '1.1-2' }}<small>/5</small></div>
              </div>
              <div class="ess-note m-b-12"><mat-icon>shield</mat-icon>{{ 'recruitment.interviews.independenceNote' | translate }}</div>
              <div class="rec-screen-line" *ngFor="let c of criteria">
                <div class="rec-screen-head">
                  <div>
                    <span class="f-w-600">{{ 'recruitment.interviews.criteria.' + c | translate }}</span>
                    <div class="ess-sub">{{ 'recruitment.interviews.criteriaHint.' + c | translate }}</div>
                  </div>
                  <div class="rec-score-pills" role="radiogroup" [attr.aria-label]="'recruitment.interviews.criteria.' + c | translate">
                    <button type="button" *ngFor="let s of [1, 2, 3, 4, 5]" role="radio" [attr.aria-checked]="e[c] === s" [disabled]="f.readOnly"
                      [class.active]="e[c] === s" (click)="e[c] = s" [matTooltip]="'recruitment.interviews.scale.' + s | translate">{{ s }}</button>
                  </div>
                </div>
              </div>
              <div class="f-w-600 m-t-16 m-b-8">{{ 'recruitment.interviews.recommendation' | translate }} *</div>
              <mat-button-toggle-group [value]="e.recommendation" (change)="e.recommendation = $event.value" [disabled]="f.readOnly" class="rec-wrap-toggle">
                <mat-button-toggle *ngFor="let r of recs" [value]="r">{{ 'recruitment.enums.interviewRec.' + r | translate }}</mat-button-toggle>
              </mat-button-toggle-group>
              <div class="ess-form-grid m-t-16">
                <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.interviews.strengths' | translate }}</mat-label>
                  <textarea matInput rows="3" maxlength="2000" [(ngModel)]="e.strengths" [disabled]="f.readOnly"></textarea></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.interviews.concerns' | translate }}</mat-label>
                  <textarea matInput rows="3" maxlength="2000" [(ngModel)]="e.concerns" [disabled]="f.readOnly"></textarea></mat-form-field>
                <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.interviews.comments' | translate }}</mat-label>
                  <textarea matInput rows="3" maxlength="3000" [(ngModel)]="e.comments" [disabled]="f.readOnly"></textarea></mat-form-field>
                <mat-form-field appearance="outline" class="ess-span-all" *ngIf="needsReason">
                  <mat-label>{{ 'recruitment.interviews.editReason' | translate }}</mat-label>
                  <textarea matInput rows="2" maxlength="1000" [(ngModel)]="reason" required></textarea></mat-form-field>
              </div>
              <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let x of errors">{{ x | translate }}</li></ul></div>
              <div class="ess-form-actions" *ngIf="!f.readOnly">
                <button mat-stroked-button *ngIf="f.evaluation.status !== 'Submitted'" [disabled]="saving" (click)="save(false)"><mat-icon>save</mat-icon>{{ 'recruitment.interviews.saveDraft' | translate }}</button>
                <button mat-flat-button color="primary" [disabled]="saving || !complete || (needsReason && !reason.trim())" (click)="save(true)"><mat-icon>send</mat-icon>{{ 'recruitment.interviews.submit' | translate }}</button>
              </div>
            </mat-card-content>
          </mat-card>
        </div>
        <div class="rec-form-side">
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>person</mat-icon>{{ 'recruitment.candidates.profile' | translate }}</div>
              <dl class="rec-kv" *ngIf="f.candidate as c">
                <dt>{{ 'recruitment.profile.currentJobTitle' | translate }}</dt><dd>{{ c.currentJobTitle || '—' }}</dd>
                <dt>{{ 'recruitment.profile.currentEmployer' | translate }}</dt><dd>{{ c.currentEmployer || '—' }}</dd>
                <dt>{{ 'recruitment.profile.experienceYears' | translate }}</dt><dd>{{ c.totalExperienceYears ?? '—' }}</dd>
                <dt>{{ 'recruitment.profile.city' | translate }}</dt><dd>{{ c.city || '—' }}</dd>
              </dl>
              <div class="rec-sub-list" *ngIf="f.candidate?.educations?.length">
                <div class="f-w-600">{{ 'recruitment.profile.education' | translate }}</div>
                <div class="ess-sub" *ngFor="let ed of f.candidate!.educations">{{ ed.degree }}<ng-container *ngIf="ed.major"> · {{ ed.major }}</ng-container><ng-container *ngIf="ed.university"> · {{ ed.university }}</ng-container></div>
              </div>
              <div class="rec-sub-list" *ngIf="f.candidate?.experiences?.length">
                <div class="f-w-600">{{ 'recruitment.profile.experience' | translate }}</div>
                <div class="ess-sub" *ngFor="let x of f.candidate!.experiences">{{ x.position }} · {{ x.company }}</div>
              </div>
              <div class="rec-sub-list" *ngIf="f.candidate?.skills?.length">
                <span class="ess-chip" *ngFor="let s of f.candidate!.skills">{{ s.name }}</span>
              </div>
              <div class="f-w-600 m-t-12">{{ 'recruitment.files.title' | translate }}</div>
              <app-rec-files entity="Candidate" [entityId]="f.candidate?.id || 0" [files]="f.candidateFiles"></app-rec-files>
            </mat-card-content>
          </mat-card>
          <mat-card class="cardWithShadow theme-card ess-card" *ngIf="f.interview.candidateNotes || f.interview.location || f.interview.meetingUrl">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>event</mat-icon>{{ 'recruitment.interviews.details' | translate }}</div>
              <dl class="rec-kv">
                <dt>{{ 'recruitment.interviews.mode' | translate }}</dt><dd>{{ 'recruitment.enums.interviewMode.' + f.interview.mode | translate }}</dd>
                <ng-container *ngIf="f.interview.location"><dt>{{ 'recruitment.interviews.location' | translate }}</dt><dd>{{ f.interview.location }}</dd></ng-container>
                <ng-container *ngIf="f.interview.meetingUrl"><dt>{{ 'recruitment.interviews.meetingUrl' | translate }}</dt><dd><a [href]="f.interview.meetingUrl" target="_blank" rel="noopener">{{ 'recruitment.interviews.join' | translate }}</a></dd></ng-container>
              </dl>
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </ng-container>`,
})
export class EvaluationFormComponent extends BaseService implements OnInit {
  id = 0;
  evaluatorId: number | null = null;
  f?: EvaluationForm;
  e: any = {};
  reason = '';
  criteria = EvaluationCriteria;
  recs = InterviewRecommendations;
  loading = false;
  saving = false;
  errors: string[] = [];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService) {
    super(injector);
  }

  get editingOther(): boolean { return !!this.evaluatorId; }
  get started(): boolean { return !!this.f && new Date(this.f.interview.scheduledAt).getTime() <= Date.now(); }
  get needsReason(): boolean { return this.editingOther && this.f?.evaluation.status === 'Submitted' && !this.f.readOnly; }
  get complete(): boolean { return this.criteria.every((c) => this.e[c] >= 1 && this.e[c] <= 5) && !!this.e.recommendation; }
  get avg(): number {
    const v = this.criteria.map((c) => this.e[c]).filter((x) => x);
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
  }

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe((p) => {
      this.id = +(p.get('id') ?? 0);
      const ev = this.activatedRoute.snapshot.queryParamMap.get('evaluator');
      this.evaluatorId = ev ? +ev : null;
      this.load();
    });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getEvaluation(this.id), [{ key: 'evaluatorId', value: this.evaluatorId }]).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) { this.router.navigate(['/recruitment/my-interviews']); return; }
      this.f = res.data;
      this.e = { ...this.f!.evaluation };
    });
  }

  save(submit: boolean): void {
    this.errors = [];
    if (submit && !this.complete) { this.errors = ['recruitment.interviews.completeAll']; return; }
    this.saving = true;
    const body: any = { interviewId: this.id, evaluatorId: this.evaluatorId ?? 0, submit, reason: this.reason };
    for (const c of this.criteria) body[c] = this.e[c] ?? null;
    Object.assign(body, { recommendation: this.e.recommendation ?? null, strengths: this.e.strengths, concerns: this.e.concerns, comments: this.e.comments });
    this.http.POST(RecruitmentController.saveEvaluation, body).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) { this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])]; return; }
      this.alert.success(submit ? 'recruitment.interviews.submitted' : 'recruitment.interviews.draftSaved');
      this.reason = '';
      this.load();
    });
  }
}
