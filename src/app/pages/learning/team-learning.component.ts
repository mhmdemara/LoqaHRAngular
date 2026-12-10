import { Component, EventEmitter, Inject, Input, OnInit, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { LearningController } from 'src/base/APIs/LearningController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfPerson, listOf } from '../performance/performance.models';
import { Course, Enrollment, EnrollmentStatus, License, LicenseState, LearningRecord, LearningSummary, MandatoryCourse, MandatoryStatus, Session, TrainingNeed } from './learning.models';

/** Mandatory courses with their due date and status. */
@Component({
  selector: 'app-mandatory-table',
  template: `
    <table class="lines" *ngIf="rows.length; else none">
      <thead>
        <tr>
          <th *ngIf="showEmployee">{{ 'records.employee' | translate }}</th>
          <th>{{ 'learn.course' | translate }}</th>
          <th>{{ 'learn.plan' | translate }}</th>
          <th>{{ 'learn.dueDate' | translate }}</th>
          <th>{{ 'records.status' | translate }}</th>
          <th *ngIf="enrollable"></th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let m of rows">
          <td *ngIf="showEmployee"><b>{{ m.employee.name }}</b> <small class="muted-text">{{ m.employee.code }}</small></td>
          <td>{{ m.courseTitle }}</td>
          <td class="small muted-text">{{ m.planName }}</td>
          <td class="nowrap">{{ m.dueDate | date: 'yyyy-MM-dd' }}</td>
          <td>
            <app-perf-status [s]="m.status" prefix="learn.mandatoryStatus"></app-perf-status>
            <small class="muted-text d-block" *ngIf="m.completedOn">{{ m.completedOn | date: 'yyyy-MM-dd' }}<ng-container *ngIf="m.expiresOn"> → {{ m.expiresOn | date: 'yyyy-MM-dd' }}</ng-container></small>
          </td>
          <td class="act" *ngIf="enrollable">
            <button mat-stroked-button *ngIf="m.status === 'Pending' || m.status === 'Overdue' || m.status === 'Expired'" (click)="enroll.emit(m)">{{ 'learn.enroll' | translate }}</button>
          </td>
        </tr>
      </tbody>
    </table>
    <ng-template #none><div class="empty">{{ 'learn.noMandatory' | translate }}</div></ng-template>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class MandatoryTableComponent {
  @Input() rows: MandatoryCourse[] = [];
  @Input() showEmployee = true;
  @Input() enrollable = false;
  @Output() enroll = new EventEmitter<MandatoryCourse>();
}

/** Learning record lines. */
@Component({
  selector: 'app-record-table',
  template: `
    <table class="lines" *ngIf="rows.length; else none">
      <thead>
        <tr>
          <th *ngIf="showEmployee">{{ 'records.employee' | translate }}</th>
          <th>{{ 'learn.title' | translate }}</th>
          <th>{{ 'learn.type' | translate }}</th>
          <th>{{ 'learn.completedOn' | translate }}</th>
          <th>{{ 'learn.hours' | translate }}</th>
          <th>{{ 'learn.score' | translate }}</th>
          <th>{{ 'learn.validUntil' | translate }}</th>
          <th *ngIf="manage"></th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let r of rows">
          <td *ngIf="showEmployee"><b>{{ r.employee.name }}</b> <small class="muted-text">{{ r.employee.code }}</small></td>
          <td>{{ r.title }}<small class="muted-text d-block" *ngIf="r.provider || r.certificateNumber">{{ r.provider }}<ng-container *ngIf="r.certificateNumber"> · {{ 'learn.certificateNo' | translate }} {{ r.certificateNumber }}</ng-container></small></td>
          <td class="small">{{ ('learn.recordTypes.' + r.type) | translate }}<small class="muted-text d-block">{{ ('learn.sources.' + r.source) | translate }}</small></td>
          <td class="nowrap">{{ r.completedOn | date: 'yyyy-MM-dd' }}</td>
          <td dir="ltr">{{ r.hours | number: '1.0-1' }}</td>
          <td dir="ltr">{{ r.score ?? '—' }}</td>
          <td class="nowrap" [class.danger-text]="r.isExpired">{{ r.expiresOn ? (r.expiresOn | date: 'yyyy-MM-dd') : '—' }}</td>
          <td class="act" *ngIf="manage">
            <button mat-icon-button *ngIf="r.source === 'Manual'" (click)="edit.emit(r)"><mat-icon>edit</mat-icon></button>
            <button mat-icon-button color="warn" *ngIf="r.source !== 'Enrollment'" (click)="remove.emit(r)"><mat-icon>delete_outline</mat-icon></button>
          </td>
        </tr>
      </tbody>
    </table>
    <ng-template #none><div class="empty">{{ 'learn.noRecords' | translate }}</div></ng-template>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class RecordTableComponent {
  @Input() rows: LearningRecord[] = [];
  @Input() showEmployee = true;
  @Input() manage = false;
  @Output() edit = new EventEmitter<LearningRecord>();
  @Output() remove = new EventEmitter<LearningRecord>();
}

/** Professional licenses (employee documents of a license type). */
@Component({
  selector: 'app-license-table',
  template: `
    <table class="lines" *ngIf="rows.length; else none">
      <thead>
        <tr>
          <th *ngIf="showEmployee">{{ 'records.employee' | translate }}</th>
          <th>{{ 'learn.license' | translate }}</th>
          <th>{{ 'learn.number' | translate }}</th>
          <th>{{ 'learn.issuer' | translate }}</th>
          <th>{{ 'learn.expiry' | translate }}</th>
          <th>{{ 'records.status' | translate }}</th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let l of rows">
          <td *ngIf="showEmployee"><b>{{ l.employee.name }}</b> <small class="muted-text">{{ l.employee.code }}</small></td>
          <td>{{ l.typeName }}<mat-icon class="tiny-ic" *ngIf="l.hasFile">attach_file</mat-icon></td>
          <td dir="ltr">{{ l.number || '—' }}</td>
          <td class="small">{{ l.issuer || '—' }}</td>
          <td class="nowrap">{{ l.expiryDate ? (l.expiryDate | date: 'yyyy-MM-dd') : '—' }}
            <small class="muted-text d-block" *ngIf="l.daysLeft != null && l.daysLeft >= 0">{{ 'learn.daysLeft' | translate: { n: l.daysLeft } }}</small></td>
          <td><app-perf-status [s]="l.state" prefix="learn.licenseState"></app-perf-status></td>
        </tr>
      </tbody>
    </table>
    <ng-template #none><div class="empty">{{ 'learn.noLicenses' | translate }}</div></ng-template>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class LicenseTableComponent {
  @Input() rows: License[] = [];
  @Input() showEmployee = true;
}

/** /learning/team — my team's learning (HR: everyone): requests, mandatory compliance, record, licenses, needs. */
@Component({
  selector: 'app-team-learning',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="tiles" *ngIf="sum">
          <div class="tile t-danger"><span class="v">{{ sum.pendingRequests }}</span><span class="l">{{ 'learn.pendingRequests' | translate }}</span></div>
          <div class="tile" [class.t-success]="(sum.compliance ?? 100) >= 90" [class.t-warning]="(sum.compliance ?? 100) < 90">
            <span class="v" dir="ltr">{{ sum.compliance == null ? '—' : (sum.compliance | number: '1.0-0') + '%' }}</span><span class="l">{{ 'learn.compliance' | translate }}</span>
          </div>
          <div class="tile t-danger"><span class="v">{{ sum.overdueMandatory }}</span><span class="l">{{ 'learn.overdue' | translate }}</span></div>
          <div class="tile t-success"><span class="v">{{ sum.completionsThisYear }}</span><span class="l">{{ 'learn.completionsYear' | translate }}</span></div>
          <div class="tile"><span class="v" dir="ltr">{{ sum.hoursThisYear | number: '1.0-0' }}</span><span class="l">{{ 'learn.hoursThisYear' | translate }}</span></div>
          <div class="tile"><span class="v" dir="ltr">{{ sum.averageRating ?? '—' }}</span><span class="l">{{ 'learn.avgRating' | translate }}</span></div>
          <div class="tile t-warning"><span class="v">{{ sum.licensesExpiring }}</span><span class="l">{{ 'learn.licensesExpiring' | translate }}</span></div>
          <div class="tile t-danger"><span class="v">{{ sum.licensesExpired }}</span><span class="l">{{ 'learn.licensesExpired' | translate }}</span></div>
          <div class="tile" *ngIf="isHr"><span class="v" dir="ltr">{{ sum.costThisYear | number: '1.0-0' }}</span><span class="l">{{ 'learn.costYear' | translate }}</span></div>
        </div>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'perf.searchEmployee' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" (keyup.enter)="reload()" />
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="enrollPeople(null)"><mat-icon>group_add</mat-icon>{{ 'learn.enrollEmployees' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms" (selectedIndexChange)="tab = $event; reload()">
          <mat-tab [label]="'learn.enrollments' | translate">
            <div class="rec-toolbar m-t-12">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
                <mat-label>{{ 'records.status' | translate }}</mat-label>
                <mat-select [(ngModel)]="enrStatus" (selectionChange)="reload()">
                  <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
                  <mat-option *ngFor="let s of enrStatuses" [value]="s">{{ ('learn.status.' + s) | translate }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <table class="lines" *ngIf="enrollments.length; else noEnr">
              <thead><tr><th>{{ 'records.employee' | translate }}</th><th>{{ 'learn.course' | translate }}</th><th>{{ 'learn.dates' | translate }}</th><th>{{ 'learn.source' | translate }}</th><th>{{ 'records.status' | translate }}</th><th></th></tr></thead>
              <tbody>
                <tr *ngFor="let e of enrollments">
                  <td><b>{{ e.employee.name }}</b> <small class="muted-text">{{ e.employee.code }}</small></td>
                  <td>{{ e.courseTitle }}<small class="muted-text d-block" *ngIf="e.reason">{{ e.reason }}</small></td>
                  <td class="nowrap">{{ e.sessionStart ? (e.sessionStart | date: 'yyyy-MM-dd') : ('learn.selfPaced' | translate) }}</td>
                  <td class="small">{{ ('learn.sources2.' + e.source) | translate }}</td>
                  <td><app-perf-status [s]="e.status" prefix="learn.status"></app-perf-status>
                    <small class="muted-text d-block" *ngIf="e.status === 'PendingApproval'"><a routerLink="/approvals">{{ 'learn.inApprovals' | translate }}</a></small></td>
                  <td class="act"><button mat-button color="warn" *ngIf="e.canCancel" (click)="cancel(e)">{{ 'actions.cancel' | translate }}</button></td>
                </tr>
              </tbody>
            </table>
            <ng-template #noEnr><div class="empty">{{ 'learn.noEnrollments' | translate }}</div></ng-template>
          </mat-tab>
          <mat-tab [label]="'learn.mandatoryTab' | translate">
            <div class="rec-toolbar m-t-12">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
                <mat-label>{{ 'records.status' | translate }}</mat-label>
                <mat-select [(ngModel)]="manStatus" (selectionChange)="reload()">
                  <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
                  <mat-option *ngFor="let s of manStatuses" [value]="s">{{ ('learn.mandatoryStatus.' + s) | translate }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <app-mandatory-table [rows]="mandatoryFiltered" [enrollable]="true" (enroll)="enrollMandatory($event)"></app-mandatory-table>
          </mat-tab>
          <mat-tab [label]="'learn.record' | translate">
            <app-record-table [rows]="records" class="m-t-12 d-block"></app-record-table>
          </mat-tab>
          <mat-tab [label]="'learn.licenses' | translate">
            <div class="rec-toolbar m-t-12">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
                <mat-label>{{ 'records.status' | translate }}</mat-label>
                <mat-select [(ngModel)]="licState" (selectionChange)="reload()">
                  <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
                  <mat-option *ngFor="let s of licStates" [value]="s">{{ ('learn.licenseState.' + s) | translate }}</mat-option>
                </mat-select>
              </mat-form-field>
              <span class="muted-text small">{{ 'learn.licensesHint' | translate }}</span>
            </div>
            <app-license-table [rows]="licenses"></app-license-table>
          </mat-tab>
          <mat-tab [label]="'learn.needs' | translate">
            <div class="note m-t-12"><mat-icon>info</mat-icon>{{ 'learn.needsHint' | translate }}</div>
            <table class="lines" *ngIf="needs.length; else noNeeds">
              <thead><tr><th>{{ 'learn.courseOrCompetency' | translate }}</th><th>{{ 'perf.employees' | translate }}</th><th>{{ 'learn.covered' | translate }}</th><th></th></tr></thead>
              <tbody>
                <tr *ngFor="let n of needs">
                  <td><b>{{ n.courseTitle || n.competencyName || ('learn.unspecified' | translate) }}</b>
                    <small class="muted-text d-block">{{ peopleNames(n) }}</small></td>
                  <td dir="ltr">{{ n.employees }}</td>
                  <td dir="ltr">{{ n.covered }} / {{ n.employees }}</td>
                  <td class="act"><button mat-stroked-button *ngIf="n.courseId && n.covered < n.employees" (click)="enrollNeed(n)">{{ 'learn.enroll' | translate }}</button></td>
                </tr>
              </tbody>
            </table>
            <ng-template #noNeeds><div class="empty">{{ 'learn.noNeeds' | translate }}</div></ng-template>
          </mat-tab>
        </mat-tab-group>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class TeamLearningComponent implements OnInit {
  readonly enrStatuses: EnrollmentStatus[] = ['PendingApproval', 'Enrolled', 'Completed', 'NoShow', 'Failed', 'Rejected', 'Cancelled'];
  readonly manStatuses: MandatoryStatus[] = ['Overdue', 'Expired', 'Pending', 'InProgress', 'Completed'];
  readonly licStates: LicenseState[] = ['Expired', 'ExpiringSoon', 'Valid', 'NoExpiry'];
  readonly isHr: boolean;
  sum: LearningSummary | null = null;
  tab = 0;
  search = '';
  enrStatus: EnrollmentStatus | '' = '';
  manStatus: MandatoryStatus | '' = '';
  licState: LicenseState | '' = '';
  enrollments: Enrollment[] = [];
  mandatory: MandatoryCourse[] = [];
  records: LearningRecord[] = [];
  licenses: License[] = [];
  needs: TrainingNeed[] = [];
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
  }

  ngOnInit(): void {
    this.http.GET(LearningController.summary).subscribe((r) => (this.sum = r?.isSuccess ? r.data : null));
    this.reload();
  }

  get mandatoryFiltered(): MandatoryCourse[] {
    const s = this.search.trim().toLowerCase();
    return this.mandatory.filter((m) => !s || m.employee.name.toLowerCase().includes(s) || (m.employee.code ?? '').toLowerCase().includes(s) || m.courseTitle.toLowerCase().includes(s));
  }

  peopleNames(n: TrainingNeed): string {
    const names = n.people.map((p) => p.name);
    return names.length > 6 ? names.slice(0, 6).join('، ') + ` +${names.length - 6}` : names.join('، ');
  }

  reload(): void {
    const s = this.search.trim();
    const p = (extra: any[] = []) => [...(s ? [{ key: 'search', value: s }] : []), ...extra];
    this.loading = true;
    const done = () => (this.loading = false);
    switch (this.tab) {
      case 0:
        this.http.GET(LearningController.enrollments, p([{ key: 'team', value: true }, ...(this.enrStatus ? [{ key: 'status', value: this.enrStatus }] : [])]))
          .subscribe((r) => { done(); this.enrollments = listOf<Enrollment>(r); });
        break;
      case 1:
        this.http.GET(LearningController.teamMandatory, this.manStatus ? [{ key: 'status', value: this.manStatus }] : [])
          .subscribe((r) => { done(); this.mandatory = listOf<MandatoryCourse>(r); });
        break;
      case 2:
        this.http.GET(LearningController.records, p()).subscribe((r) => { done(); this.records = listOf<LearningRecord>(r); });
        break;
      case 3:
        this.http.GET(LearningController.licenses, p([{ key: 'team', value: true }, ...(this.licState ? [{ key: 'state', value: this.licState }] : [])]))
          .subscribe((r) => { done(); this.licenses = listOf<License>(r); });
        break;
      default:
        this.http.GET(LearningController.trainingNeeds).subscribe((r) => { done(); this.needs = listOf<TrainingNeed>(r); });
    }
  }

  async cancel(e: Enrollment): Promise<void> {
    if (!(await this.alert.confirm('learn.confirmCancelFor', { name: e.employee.name, course: e.courseTitle }, 'actions.confirm', true))) return;
    this.http.POST(LearningController.cancelEnrollment, e.id).subscribe((r) => this.alert.fromResponse(r) && this.reload());
  }

  enrollPeople(preset: EnrollPreset | null): void {
    this.dialog.open(EnrollDialogComponent, { data: preset, width: '720px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.reload());
  }

  enrollMandatory(m: MandatoryCourse): void {
    this.enrollPeople({ courseId: m.courseId, people: [m.employee], learningPlanId: m.planId });
  }

  enrollNeed(n: TrainingNeed): void {
    this.enrollPeople({ courseId: n.courseId!, people: n.people });
  }
}

export interface EnrollPreset {
  courseId?: number;
  sessionId?: number;
  people?: PerfPerson[];
  learningPlanId?: number;
}

/** Manager / HR enrolls employees in a course (session or self-paced), without approval. */
@Component({
  selector: 'app-enroll-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'learn.enrollEmployees' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'learn.course' | translate }}</mat-label>
        <mat-select [(ngModel)]="courseId" (selectionChange)="loadSessions()">
          <mat-option *ngFor="let c of courses" [value]="c.id">{{ c.code }} · {{ c.title }}</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic" *ngIf="course && course.delivery !== 'ELearning'">
        <mat-label>{{ 'learn.session' | translate }}</mat-label>
        <mat-select [(ngModel)]="sessionId">
          <mat-option *ngFor="let s of sessions" [value]="s.id" [disabled]="s.seatsLeft === 0">
            {{ s.startDate | date: 'yyyy-MM-dd' }} · {{ s.location || '—' }} · {{ 'learn.seatsLeft' | translate: { n: s.capacity ? s.seatsLeft : '∞' } }}
          </mat-option>
        </mat-select>
        <mat-hint *ngIf="!sessions.length">{{ 'learn.noSessions' | translate }}</mat-hint>
      </mat-form-field>
      <div class="m-t-12"><app-perf-person-picker label="learn.addEmployee" (picked)="add($event)"></app-perf-person-picker></div>
      <div class="d-flex flex-wrap gap-8 m-t-8">
        <span class="pst info" *ngFor="let p of people; let i = index">{{ p.name }} <mat-icon class="tiny-ic" style="cursor: pointer" (click)="people.splice(i, 1)">close</mat-icon></span>
      </div>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'learn.why' | translate }}</mat-label>
        <input matInput [(ngModel)]="reason" maxlength="1000" />
      </mat-form-field>
      <div class="ess-note m-t-12">{{ 'learn.enrollHint' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="saving || !courseId || !people.length || (course?.delivery !== 'ELearning' && !sessionId)">
        {{ 'learn.enrollN' | translate: { n: people.length } }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class EnrollDialogComponent implements OnInit {
  courses: Course[] = [];
  sessions: Session[] = [];
  courseId: number | null;
  sessionId: number | null;
  people: PerfPerson[];
  reason = '';
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<EnrollDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: EnrollPreset | null) {
    this.courseId = data?.courseId ?? null;
    this.sessionId = data?.sessionId ?? null;
    this.people = [...(data?.people ?? [])];
  }

  ngOnInit(): void {
    this.http.GET(LearningController.courses).subscribe((r) => (this.courses = listOf<Course>(r)));
    if (this.courseId) this.loadSessions();
  }

  get course(): Course | undefined {
    return this.courses.find((c) => c.id === this.courseId);
  }

  loadSessions(): void {
    if (!this.data?.sessionId) this.sessionId = null;
    this.http.GET(LearningController.sessions, [{ key: 'courseId', value: this.courseId }]).subscribe((r) => {
      this.sessions = listOf<Session>(r).filter((s) => s.status === 'Open' || s.status === 'Planned');
    });
  }

  add(p: PerfPerson | null): void {
    if (p && !this.people.some((x) => x.id === p.id)) this.people.push(p);
  }

  save(): void {
    this.saving = true;
    const body = { courseId: this.courseId, sessionId: this.course?.delivery === 'ELearning' ? null : this.sessionId, userIds: this.people.map((p) => p.id), reason: this.reason.trim() || null, learningPlanId: this.data?.learningPlanId ?? null };
    this.http.POST(LearningController.enroll, body).subscribe((r: any) => {
      this.saving = false;
      if (r?.isSuccess) {
        this.alert.fromResponse(r, 'learn.enrolledDone');
        this.ref.close(true);
      } else {
        if (Array.isArray(r?.data)) r.error = r.data;
        this.alert.fromResponse(r);
        if (r?.message && /enrolled/.test(r.message) && !/^0 /.test(r.message)) this.ref.close(true);
      }
    });
  }
}
