import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { LearningController } from 'src/base/APIs/LearningController';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { saveBlob } from '../recruitment/shared/rec-files.component';
import { Competency, JobProfile, PerfPerson, listOf, todayYmd, withDetails, ymd } from '../performance/performance.models';
import {
  Course, CourseCompetency, DELIVERIES, Enrollment, EnrollmentStatus, ImportResult, LearningPlan, LearningRecord, Lookup, MandatoryCourse,
  MandatoryStatus, PlanTarget, RECORD_TYPES, Session, TARGET_TYPES,
} from './learning.models';
import { EnrollDialogComponent } from './team-learning.component';

// ============================================================================ courses

/** /learning/admin/courses — the catalog (HR). */
@Component({
  selector: 'app-courses-admin',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'learn.searchCourse' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" (keyup.enter)="load()" />
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'learn.newCourse' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <table class="lines" *ngIf="rows.length; else none">
          <thead><tr><th>{{ 'learn.course' | translate }}</th><th>{{ 'learn.delivery' | translate }}</th><th>{{ 'learn.hours' | translate }}</th><th>{{ 'learn.cost' | translate }}</th><th>{{ 'learn.upcoming' | translate }}</th><th>{{ 'learn.completions' | translate }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let c of rows" [style.opacity]="c.isActive ? 1 : 0.55">
              <td><b>{{ c.title }}</b><small class="muted-text d-block"><span dir="ltr">{{ c.code }}</span><ng-container *ngIf="c.categoryName"> · {{ c.categoryName }}</ng-container><ng-container *ngIf="c.validityMonths"> · {{ 'learn.validFor' | translate: { n: c.validityMonths } }}</ng-container></small></td>
              <td class="small">{{ ('learn.deliveries.' + c.delivery) | translate }}<small class="muted-text d-block">{{ c.provider === 'External' ? c.providerName || ('learn.external' | translate) : ('learn.internal' | translate) }}</small></td>
              <td dir="ltr">{{ c.durationHours }}</td>
              <td dir="ltr">{{ c.cost | number: '1.0-2' }}</td>
              <td dir="ltr">{{ c.delivery === 'ELearning' ? '—' : c.upcomingSessions }}</td>
              <td dir="ltr">{{ c.completions }}<ng-container *ngIf="c.averageRating"> · ★{{ c.averageRating }}</ng-container></td>
              <td class="act">
                <a mat-stroked-button *ngIf="c.delivery !== 'ELearning'" routerLink="/learning/admin/sessions" [queryParams]="{ course: c.id }">{{ 'learn.sessions' | translate }}</a>
                <button mat-icon-button (click)="edit(c)"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button color="warn" (click)="remove(c)"><mat-icon>delete_outline</mat-icon></button>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'learn.noCourses' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class CoursesAdminComponent implements OnInit {
  rows: Course[] = [];
  search = '';
  loading = false;
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading = true;
    this.http.GET(LearningController.courses, [{ key: 'manage', value: true }, ...(this.search.trim() ? [{ key: 'search', value: this.search.trim() }] : [])])
      .subscribe((r) => { this.loading = false; this.rows = listOf<Course>(r); });
  }
  edit(c: Course | null): void {
    this.dialog.open(CourseDialogComponent, { data: c, width: '820px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
  async remove(c: Course): Promise<void> {
    if (!(await this.alert.confirm('learn.confirmDeleteCourse', { name: c.title }, 'actions.delete', true))) return;
    this.http.POST(LearningController.deleteCourse, c.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.load());
  }
}

@Component({
  selector: 'app-course-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'learn.editCourse' : 'learn.newCourse') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="grid-4">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.code' | translate }}</mat-label><input matInput [(ngModel)]="v.code" maxlength="30" dir="ltr" required /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" style="grid-column: span 3"><mat-label>{{ 'learn.title' | translate }}</mat-label><input matInput [(ngModel)]="v.title" maxlength="200" required /></mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic"><mat-label>{{ 'perf.description' | translate }}</mat-label><textarea matInput rows="3" [(ngModel)]="v.description" maxlength="3000"></textarea></mat-form-field>
      <div class="grid-4 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'learn.category' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.categoryId"><mat-option [value]="null">—</mat-option><mat-option *ngFor="let c of categories" [value]="c.id">{{ c.name }}</mat-option></mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'learn.delivery' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.delivery"><mat-option *ngFor="let d of deliveries" [value]="d">{{ ('learn.deliveries.' + d) | translate }}</mat-option></mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'learn.provider' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.provider"><mat-option value="Internal">{{ 'learn.internal' | translate }}</mat-option><mat-option value="External">{{ 'learn.external' | translate }}</mat-option></mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="v.provider === 'External'"><mat-label>{{ 'learn.providerName' | translate }}</mat-label><input matInput [(ngModel)]="v.providerName" maxlength="150" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.hours' | translate }}</mat-label><input matInput type="number" min="0" [(ngModel)]="v.durationHours" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.costPer' | translate }}</mat-label><input matInput type="number" min="0" [(ngModel)]="v.cost" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.validityMonths' | translate }}</mat-label><input matInput type="number" min="1" max="120" [(ngModel)]="v.validityMonths" dir="ltr" /><mat-hint>{{ 'learn.validityHint' | translate }}</mat-hint></mat-form-field>
      </div>
      <div class="grid-2" *ngIf="v.delivery === 'ELearning'">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.url' | translate }}</mat-label><input matInput [(ngModel)]="v.url" maxlength="500" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.externalCode' | translate }}</mat-label><input matInput [(ngModel)]="v.externalCode" maxlength="100" dir="ltr" /><mat-hint>{{ 'learn.externalCodeHint' | translate }}</mat-hint></mat-form-field>
      </div>
      <div class="d-flex gap-24 flex-wrap m-t-12">
        <mat-slide-toggle [(ngModel)]="v.selfEnroll" color="primary">{{ 'learn.selfEnroll' | translate }}</mat-slide-toggle>
        <mat-slide-toggle [(ngModel)]="v.isActive" color="primary">{{ 'requestTypes.fields.isActive' | translate }}</mat-slide-toggle>
      </div>
      <div class="section-label m-t-12">{{ 'learn.develops' | translate }}</div>
      <table class="lines">
        <tbody>
          <tr *ngFor="let x of comps; let i = index">
            <td><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><mat-select [(ngModel)]="x.competencyId"><mat-option *ngFor="let c of competencies" [value]="c.id">{{ c.name }}</mat-option></mat-select></mat-form-field></td>
            <td style="width: 120px"><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><mat-label>{{ 'perf.level' | translate }}</mat-label><mat-select [(ngModel)]="x.level"><mat-option *ngFor="let l of [1, 2, 3, 4, 5]" [value]="l">{{ l }}</mat-option></mat-select></mat-form-field></td>
            <td class="act"><button mat-icon-button (click)="comps.splice(i, 1)"><mat-icon>delete_outline</mat-icon></button></td>
          </tr>
        </tbody>
      </table>
      <button mat-stroked-button class="m-t-8" (click)="comps.push({ competencyId: 0, level: 3 })"><mat-icon>add</mat-icon>{{ 'perf.addCompetency' | translate }}</button>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class CourseDialogComponent implements OnInit {
  readonly deliveries = DELIVERIES;
  categories: Lookup[] = [];
  competencies: Competency[] = [];
  comps: CourseCompetency[];
  v: any;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<CourseDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: Course | null) {
    const c = data;
    this.v = {
      code: c?.code ?? '', title: c?.title ?? '', description: c?.description ?? '', categoryId: c?.categoryId ?? null, delivery: c?.delivery ?? 'Classroom',
      provider: c?.provider ?? 'Internal', providerName: c?.providerName ?? '', durationHours: c?.durationHours ?? 8, cost: c?.cost ?? 0,
      url: c?.url ?? '', externalCode: c?.externalCode ?? '', validityMonths: c?.validityMonths ?? null, selfEnroll: c?.selfEnroll ?? true, isActive: c?.isActive ?? true,
    };
    this.comps = (c?.competencies ?? []).map((x) => ({ ...x }));
  }
  ngOnInit(): void {
    this.http.GET(LearningController.categories).subscribe((r) => (this.categories = listOf<Lookup>(r)));
    this.http.GET(PerformanceController.competencies).subscribe((r) => (this.competencies = listOf<Competency>(r)));
  }
  save(): void {
    const n = (x: any) => (x === '' || x == null ? null : +x);
    const body = {
      ...this.v, id: this.data?.id ?? 0, durationHours: +this.v.durationHours || 0, cost: +this.v.cost || 0, validityMonths: n(this.v.validityMonths),
      url: this.v.delivery === 'ELearning' ? this.v.url || null : null, externalCode: this.v.externalCode || null,
      competencies: this.comps.filter((x) => x.competencyId),
    };
    this.saving = true;
    this.http.POST(LearningController.saveCourse, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}

// ============================================================================ sessions

/** /learning/admin/sessions — sessions (?course= one course), roster and attendance. */
@Component({
  selector: 'app-sessions-admin',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'learn.course' | translate }}</mat-label>
            <mat-select [(ngModel)]="courseId" (selectionChange)="load()">
              <mat-option [value]="null">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let c of courses" [value]="c.id">{{ c.code }} · {{ c.title }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-slide-toggle [(ngModel)]="upcoming" color="primary" (change)="load()">{{ 'learn.upcomingOnly' | translate }}</mat-slide-toggle>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'learn.newSession' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <table class="lines" *ngIf="rows.length; else none">
          <thead><tr><th>{{ 'learn.course' | translate }}</th><th>{{ 'learn.dates' | translate }}</th><th>{{ 'learn.place' | translate }}</th><th>{{ 'learn.seats' | translate }}</th><th>{{ 'records.status' | translate }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let s of rows">
              <td><b>{{ s.courseTitle }}</b><small class="muted-text d-block" dir="ltr">{{ s.courseCode }}</small></td>
              <td class="nowrap">{{ s.startDate | date: 'yyyy-MM-dd' }}<small class="d-block muted-text" *ngIf="s.endDate !== s.startDate">→ {{ s.endDate | date: 'yyyy-MM-dd' }}</small></td>
              <td class="small">{{ s.location || '—' }}<small class="muted-text d-block" *ngIf="s.instructor">{{ s.instructor }}</small></td>
              <td dir="ltr">{{ s.enrolled }}{{ s.capacity ? ' / ' + s.capacity : '' }}<small class="d-block muted-text" *ngIf="s.pending">+{{ s.pending }} {{ 'learn.pending' | translate }}</small></td>
              <td><app-perf-status [s]="s.status" prefix="learn.sessionStatus"></app-perf-status></td>
              <td class="act">
                <button mat-flat-button color="primary" (click)="roster(s)">{{ 'learn.attendance' | translate }}</button>
                <button mat-icon-button *ngIf="s.status === 'Open' || s.status === 'Planned'" (click)="enroll(s)" [matTooltip]="'learn.enrollEmployees' | translate"><mat-icon>group_add</mat-icon></button>
                <button mat-icon-button *ngIf="s.status === 'Open' || s.status === 'Planned'" (click)="edit(s)"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button color="warn" *ngIf="s.status === 'Open' || s.status === 'Planned'" (click)="cancel(s)" [matTooltip]="'learn.cancelSession' | translate"><mat-icon>event_busy</mat-icon></button>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'learn.noSessions' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class SessionsAdminComponent implements OnInit {
  courses: Course[] = [];
  rows: Session[] = [];
  courseId: number | null = null;
  upcoming = true;
  loading = false;
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private route: ActivatedRoute) {}
  ngOnInit(): void {
    this.courseId = +(this.route.snapshot.queryParamMap.get('course') ?? 0) || null;
    this.http.GET(LearningController.courses, [{ key: 'manage', value: true }]).subscribe((r) => (this.courses = listOf<Course>(r).filter((c) => c.delivery !== 'ELearning')));
    this.load();
  }
  load(): void {
    this.loading = true;
    const p: any[] = [{ key: 'upcomingOnly', value: this.upcoming }];
    if (this.courseId) p.push({ key: 'courseId', value: this.courseId });
    this.http.GET(LearningController.sessions, p).subscribe((r) => { this.loading = false; this.rows = listOf<Session>(r); });
  }
  edit(s: Session | null): void {
    this.dialog.open(SessionDialogComponent, { data: { session: s, courses: this.courses, courseId: this.courseId }, width: '680px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }
  enroll(s: Session): void {
    this.dialog.open(EnrollDialogComponent, { data: { courseId: s.courseId, sessionId: s.id }, width: '720px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
  roster(s: Session): void {
    this.dialog.open(AttendanceDialogComponent, { data: s, width: '960px', maxWidth: '96vw' }).afterClosed().subscribe(() => this.load());
  }
  async cancel(s: Session): Promise<void> {
    if (!(await this.alert.confirm('learn.confirmCancelSession', { name: s.courseTitle, date: ymd(s.startDate) }, 'actions.confirm', true))) return;
    this.http.POST(LearningController.cancelSession, s.id).subscribe((r) => this.alert.fromResponse(r) && this.load());
  }
}

@Component({
  selector: 'app-session-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.session ? 'learn.editSession' : 'learn.newSession') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'learn.course' | translate }}</mat-label>
        <mat-select [(ngModel)]="v.courseId" [disabled]="!!data.session"><mat-option *ngFor="let c of data.courses" [value]="c.id">{{ c.code }} · {{ c.title }}</mat-option></mat-select>
      </mat-form-field>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'perf.startDate' | translate }}</mat-label><input matInput type="date" [(ngModel)]="v.startDate" required /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'perf.endDate' | translate }}</mat-label><input matInput type="date" [(ngModel)]="v.endDate" [min]="v.startDate" required /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.requestBy' | translate }}</mat-label><input matInput type="date" [(ngModel)]="v.enrollmentDeadline" [max]="v.startDate" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.capacity' | translate }}</mat-label><input matInput type="number" min="0" [(ngModel)]="v.capacity" dir="ltr" /><mat-hint>{{ 'learn.capacityHint' | translate }}</mat-hint></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.place' | translate }}</mat-label><input matInput [(ngModel)]="v.location" maxlength="200" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.instructor' | translate }}</mat-label><input matInput [(ngModel)]="v.instructor" maxlength="150" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.onlineLink' | translate }}</mat-label><input matInput [(ngModel)]="v.onlineLink" maxlength="500" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.status' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.status"><mat-option value="Planned">{{ 'learn.sessionStatus.Planned' | translate }}</mat-option><mat-option value="Open">{{ 'learn.sessionStatus.Open' | translate }}</mat-option></mat-select>
          <mat-hint>{{ 'learn.statusHint' | translate }}</mat-hint>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic"><mat-label>{{ 'perf.notes' | translate }}</mat-label><textarea matInput rows="2" [(ngModel)]="v.notes" maxlength="1000"></textarea></mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="saving || !v.courseId">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class SessionDialogComponent {
  v: any;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<SessionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { session: Session | null; courses: Course[]; courseId: number | null }) {
    const s = data.session;
    this.v = {
      courseId: s?.courseId ?? data.courseId, startDate: s ? ymd(s.startDate) : todayYmd(), endDate: s ? ymd(s.endDate) : todayYmd(),
      enrollmentDeadline: s ? ymd(s.enrollmentDeadline) : '', capacity: s?.capacity ?? 20, location: s?.location ?? '', instructor: s?.instructor ?? '',
      onlineLink: s?.onlineLink ?? '', status: s?.status ?? 'Open', notes: s?.notes ?? '',
    };
  }
  save(): void {
    this.saving = true;
    this.http.POST(LearningController.saveSession, { ...this.v, id: this.data.session?.id ?? 0, capacity: +this.v.capacity || 0, enrollmentDeadline: this.v.enrollmentDeadline || null })
      .subscribe((r) => { this.saving = false; if (this.alert.fromResponse(withDetails(r))) this.ref.close(true); });
  }
}

interface AttendanceRow { e: Enrollment; status: EnrollmentStatus; score: number | null; hours: number | null; certificateNumber: string; }

/** Roster of a session: who is enrolled / waiting, and the result of each participant. */
@Component({
  selector: 'app-attendance-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.courseTitle }} · {{ data.startDate | date: 'yyyy-MM-dd' }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
      <div class="note" *ngIf="!started"><mat-icon>info</mat-icon>{{ 'learn.attendanceLater' | translate }}</div>
      <div class="g-actions m-b-12" *ngIf="started && rows.length">
        <button mat-stroked-button (click)="all('Completed')"><mat-icon>done_all</mat-icon>{{ 'learn.allCompleted' | translate }}</button>
      </div>
      <table class="lines" *ngIf="rows.length || pending.length; else none">
        <thead><tr><th>{{ 'records.employee' | translate }}</th><th>{{ 'learn.result' | translate }}</th><th>{{ 'learn.score' | translate }}</th><th>{{ 'learn.hours' | translate }}</th><th>{{ 'learn.certificateNo' | translate }}</th></tr></thead>
        <tbody>
          <tr *ngFor="let r of rows">
            <td><b>{{ r.e.employee.name }}</b> <small class="muted-text">{{ r.e.employee.code }}</small><small class="muted-text d-block" *ngIf="r.e.feedbackRating">★ {{ r.e.feedbackRating }} {{ r.e.feedbackComment }}</small></td>
            <td style="width: 160px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="r.status" [disabled]="!started">
                  <mat-option *ngFor="let s of results" [value]="s">{{ (s === 'Enrolled' ? 'learn.notMarked' : 'learn.status.' + s) | translate }}</mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td style="width: 90px"><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput type="number" min="0" max="100" [(ngModel)]="r.score" dir="ltr" [disabled]="!started || r.status === 'NoShow'" /></mat-form-field></td>
            <td style="width: 90px"><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput type="number" min="0" [(ngModel)]="r.hours" dir="ltr" [disabled]="!started || r.status !== 'Completed'" /></mat-form-field></td>
            <td style="width: 150px"><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput [(ngModel)]="r.certificateNumber" maxlength="100" [disabled]="!started || r.status !== 'Completed'" /></mat-form-field></td>
          </tr>
          <tr *ngFor="let e of pending" style="opacity: 0.7">
            <td><b>{{ e.employee.name }}</b> <small class="muted-text">{{ e.employee.code }}</small></td>
            <td colspan="4"><app-perf-status s="PendingApproval" prefix="learn.status"></app-perf-status></td>
          </tr>
        </tbody>
      </table>
      <ng-template #none><div class="empty" *ngIf="!loading">{{ 'learn.noParticipants' | translate }}</div></ng-template>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button>
      <ng-container *ngIf="started && rows.length && data.status !== 'Cancelled'">
        <button mat-stroked-button (click)="save(false)" [disabled]="saving">{{ 'actions.save' | translate }}</button>
        <button mat-flat-button color="primary" (click)="save(true)" [disabled]="saving || data.status === 'Completed'">{{ 'learn.saveAndClose' | translate }}</button>
      </ng-container>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class AttendanceDialogComponent implements OnInit {
  readonly results: EnrollmentStatus[] = ['Enrolled', 'Completed', 'NoShow', 'Failed'];
  rows: AttendanceRow[] = [];
  pending: Enrollment[] = [];
  loading = false;
  saving = false;
  started: boolean;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<AttendanceDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: Session) {
    this.started = ymd(data.startDate) <= todayYmd();
  }
  ngOnInit(): void {
    this.loading = true;
    this.http.GET(LearningController.roster, [{ key: 'sessionId', value: this.data.id }]).subscribe((r) => {
      this.loading = false;
      const all = listOf<Enrollment>(r);
      this.pending = all.filter((e) => e.status === 'PendingApproval');
      this.rows = all.filter((e) => e.status !== 'PendingApproval').map((e) => ({ e, status: e.status, score: e.score ?? null, hours: e.hours ?? null, certificateNumber: e.certificateNumber ?? '' }));
    });
  }
  all(s: EnrollmentStatus): void {
    this.rows.filter((r) => r.status === 'Enrolled').forEach((r) => (r.status = s));
  }
  async save(close: boolean): Promise<void> {
    if (close && this.rows.some((r) => r.status === 'Enrolled')) {
      this.alert.error('learn.markAll');
      return;
    }
    if (close && !(await this.alert.confirm('learn.confirmCloseSession'))) return;
    const n = (x: any) => (x === '' || x == null ? null : +x);
    const body = {
      sessionId: this.data.id, closeSession: close,
      rows: this.rows.map((r) => ({ enrollmentId: r.e.id, status: r.status, score: n(r.score), hours: n(r.hours), certificateNumber: r.certificateNumber || null })),
    };
    this.saving = true;
    this.http.POST(LearningController.saveAttendance, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res))) this.ref.close(true);
    });
  }
}

// ============================================================================ learning plans

/** /learning/admin/plans — mandatory learning plans and their compliance. */
@Component({
  selector: 'app-plans-admin',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <div class="note" style="margin: 0; flex: 1 1 380px"><mat-icon>info</mat-icon>{{ 'learn.plansHint' | translate }}</div>
          <button mat-flat-button color="primary" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'learn.newPlan' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let p of rows" [style.opacity]="p.isActive ? 1 : 0.55">
            <div class="c-top"><span class="c-title">{{ p.name }}</span><span class="pst" [ngClass]="p.compliance >= 90 ? 'ok' : p.compliance >= 60 ? 'warn' : 'bad'" dir="ltr">{{ p.compliance | number: '1.0-0' }}%</span></div>
            <div class="c-meta">{{ 'learn.dueWithin' | translate: { n: p.dueDays } }} · {{ 'learn.fromDate' | translate }} {{ p.startDate | date: 'yyyy-MM-dd' }}</div>
            <div class="c-meta"><b>{{ 'learn.courses' | translate }}:</b> {{ names(p.courses) }}</div>
            <div class="c-meta"><b>{{ 'learn.for' | translate }}:</b> <span *ngFor="let t of p.targets; let last = last">{{ ('learn.targets.' + t.targetType) | translate }}<ng-container *ngIf="t.targetName"> {{ t.targetName }}</ng-container><ng-container *ngIf="!last"> · </ng-container></span></div>
            <app-perf-meter [value]="p.compliance"></app-perf-meter>
            <div class="c-meta">{{ 'learn.planStats' | translate: { n: p.assigned, done: p.completed, late: p.overdue } }}</div>
            <div class="c-actions">
              <button mat-flat-button color="primary" (click)="compliance(p)">{{ 'learn.compliance' | translate }}</button>
              <button mat-icon-button (click)="edit(p)"><mat-icon>edit</mat-icon></button>
              <button mat-icon-button color="warn" (click)="remove(p)"><mat-icon>delete_outline</mat-icon></button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'learn.noPlans' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class PlansAdminComponent implements OnInit {
  rows: LearningPlan[] = [];
  loading = false;
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  names(l: Lookup[]): string {
    return l.map((x) => x.name).join('، ');
  }
  load(): void {
    this.loading = true;
    this.http.GET(LearningController.plans).subscribe((r) => { this.loading = false; this.rows = listOf<LearningPlan>(r); });
  }
  edit(p: LearningPlan | null): void {
    this.dialog.open(PlanDialogComponent, { data: p, width: '760px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
  compliance(p: LearningPlan): void {
    this.dialog.open(ComplianceDialogComponent, { data: p, width: '960px', maxWidth: '96vw' }).afterClosed().subscribe(() => this.load());
  }
  async remove(p: LearningPlan): Promise<void> {
    if (!(await this.alert.confirm('learn.confirmDeletePlan', { name: p.name }, 'actions.delete', true))) return;
    this.http.POST(LearningController.deletePlan, p.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.load());
  }
}

@Component({
  selector: 'app-plan-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'learn.editPlan' : 'learn.newPlan') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic"><mat-label>{{ 'learn.planName' | translate }}</mat-label><input matInput [(ngModel)]="v.name" maxlength="150" required /></mat-form-field>
      <div class="grid-4 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.fromDate' | translate }}</mat-label><input matInput type="date" [(ngModel)]="v.startDate" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.dueDays' | translate }}</mat-label><input matInput type="number" min="1" max="730" [(ngModel)]="v.dueDays" dir="ltr" /><mat-hint>{{ 'learn.dueDaysHint' | translate }}</mat-hint></mat-form-field>
        <mat-slide-toggle [(ngModel)]="v.isActive" color="primary" style="align-self: center">{{ 'requestTypes.fields.isActive' | translate }}</mat-slide-toggle>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'learn.courses' | translate }}</mat-label>
        <mat-select [(ngModel)]="courseIds" multiple><mat-option *ngFor="let c of courses" [value]="c.id">{{ c.code }} · {{ c.title }}</mat-option></mat-select>
      </mat-form-field>
      <div class="section-label m-t-12">{{ 'learn.for' | translate }}</div>
      <table class="lines">
        <tbody>
          <tr *ngFor="let t of targets; let i = index">
            <td style="width: 180px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="t.targetType" (selectionChange)="t.targetValue = null"><mat-option *ngFor="let x of targetTypes" [value]="x">{{ ('learn.targets.' + x) | translate }}</mat-option></mat-select>
              </mat-form-field>
            </td>
            <td>
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100" *ngIf="t.targetType === 'Department'">
                <mat-label>{{ 'perf.department' | translate }}</mat-label><input matInput [(ngModel)]="t.targetValue" maxlength="50" />
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100" *ngIf="t.targetType === 'JobPosition'">
                <mat-select [(ngModel)]="t.targetValue"><mat-option *ngFor="let j of jobs" [value]="'' + j.jobPositionId">{{ j.title }}</mat-option></mat-select>
              </mat-form-field>
              <ng-container *ngIf="t.targetType === 'Employee'">
                <span *ngIf="t.targetName" class="worker">{{ t.targetName }}</span>
                <app-perf-person-picker *ngIf="!t.targetName" (picked)="pickPerson(t, $event)"></app-perf-person-picker>
              </ng-container>
            </td>
            <td class="act"><button mat-icon-button (click)="targets.splice(i, 1)"><mat-icon>delete_outline</mat-icon></button></td>
          </tr>
        </tbody>
      </table>
      <button mat-stroked-button class="m-t-8" (click)="targets.push({ targetType: 'JobPosition', targetValue: null })"><mat-icon>add</mat-icon>{{ 'learn.addTarget' | translate }}</button>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic"><mat-label>{{ 'perf.description' | translate }}</mat-label><textarea matInput rows="2" [(ngModel)]="v.description" maxlength="1000"></textarea></mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class PlanDialogComponent implements OnInit {
  readonly targetTypes = TARGET_TYPES;
  courses: Course[] = [];
  jobs: JobProfile[] = [];
  courseIds: number[];
  targets: PlanTarget[];
  v: any;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<PlanDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: LearningPlan | null) {
    const p = data;
    this.v = { name: p?.name ?? '', description: p?.description ?? '', startDate: p ? ymd(p.startDate) : todayYmd(), dueDays: p?.dueDays ?? 30, isActive: p?.isActive ?? true };
    this.courseIds = (p?.courses ?? []).map((c) => c.id);
    this.targets = (p?.targets ?? [{ targetType: 'AllEmployees', targetValue: null }]).map((t) => ({ ...t }));
  }
  ngOnInit(): void {
    this.http.GET(LearningController.courses, [{ key: 'manage', value: true }]).subscribe((r) => (this.courses = listOf<Course>(r)));
    this.http.GET(PerformanceController.jobProfiles).subscribe((r) => (this.jobs = listOf<JobProfile>(r)));
  }
  pickPerson(t: PlanTarget, p: PerfPerson | null): void {
    t.targetValue = p ? String(p.id) : null;
    t.targetName = p?.name;
  }
  save(): void {
    this.saving = true;
    const body = { ...this.v, id: this.data?.id ?? 0, dueDays: +this.v.dueDays, courseIds: this.courseIds, targets: this.targets.map((t) => ({ targetType: t.targetType, targetValue: t.targetValue })) };
    this.http.POST(LearningController.savePlan, body).subscribe((r) => { this.saving = false; if (this.alert.fromResponse(withDetails(r))) this.ref.close(true); });
  }
}

@Component({
  selector: 'app-compliance-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'learn.compliance' | translate }} · {{ data.name }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="rec-toolbar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
          <mat-label>{{ 'records.status' | translate }}</mat-label>
          <mat-select [(ngModel)]="status" (selectionChange)="load()">
            <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
            <mat-option *ngFor="let s of statuses" [value]="s">{{ ('learn.mandatoryStatus.' + s) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
      <app-mandatory-table [rows]="rows" [enrollable]="true" (enroll)="enroll($event)"></app-mandatory-table>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button></mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class ComplianceDialogComponent implements OnInit {
  readonly statuses: MandatoryStatus[] = ['Overdue', 'Expired', 'Pending', 'InProgress', 'Completed'];
  rows: MandatoryCourse[] = [];
  status: MandatoryStatus | '' = '';
  loading = false;
  constructor(private http: HttpService, private dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: LearningPlan) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading = true;
    this.http.GET(LearningController.compliance, [{ key: 'planId', value: this.data.id }, ...(this.status ? [{ key: 'status', value: this.status }] : [])])
      .subscribe((r) => { this.loading = false; this.rows = listOf<MandatoryCourse>(r); });
  }
  enroll(m: MandatoryCourse): void {
    // everyone of this plan still missing this course, in one go
    const people = this.rows.filter((x) => x.courseId === m.courseId && ['Pending', 'Overdue', 'Expired'].includes(x.status)).map((x) => x.employee);
    this.dialog.open(EnrollDialogComponent, { data: { courseId: m.courseId, people, learningPlanId: this.data.id }, width: '720px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }
}

// ============================================================================ records

/** /learning/admin/records — the learning record of everyone: manual lines and e-learning imports. */
@Component({
  selector: 'app-records-admin',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'learn.searchRecord' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" (keyup.enter)="load()" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-sm">
            <mat-label>{{ 'learn.year' | translate }}</mat-label>
            <mat-select [(ngModel)]="year" (selectionChange)="load()"><mat-option [value]="null">{{ 'timesheet.all' | translate }}</mat-option><mat-option *ngFor="let y of years" [value]="y">{{ y }}</mat-option></mat-select>
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-stroked-button (click)="importFile()"><mat-icon>upload_file</mat-icon>{{ 'learn.importCompletions' | translate }}</button>
          <button mat-flat-button color="primary" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'learn.addRecord' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <app-record-table [rows]="rows" [manage]="true" (edit)="edit($event)" (remove)="remove($event)"></app-record-table>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class RecordsAdminComponent implements OnInit {
  readonly years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
  rows: LearningRecord[] = [];
  search = '';
  year: number | null = new Date().getFullYear();
  loading = false;
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    const p: any[] = [];
    if (this.search.trim()) p.push({ key: 'search', value: this.search.trim() });
    if (this.year) p.push({ key: 'year', value: this.year });
    this.loading = true;
    this.http.GET(LearningController.records, p).subscribe((r) => { this.loading = false; this.rows = listOf<LearningRecord>(r); });
  }
  edit(r: LearningRecord | null): void {
    this.dialog.open(RecordDialogComponent, { data: r, width: '720px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
  async remove(r: LearningRecord): Promise<void> {
    if (!(await this.alert.confirm('learn.confirmDeleteRecord', { name: r.title }, 'actions.delete', true))) return;
    this.http.POST(LearningController.deleteRecord, r.id).subscribe((res) => this.alert.fromResponse(res, 'shared.deletedSuccessfully') && this.load());
  }
  importFile(): void {
    this.dialog.open(ImportCompletionsDialogComponent, { width: '820px', maxWidth: '95vw', disableClose: true }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

@Component({
  selector: 'app-record-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'learn.editRecord' : 'learn.addRecord') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-perf-person-picker *ngIf="!data" (picked)="userId = $event?.id ?? null"></app-perf-person-picker>
      <div class="worker m-b-12" *ngIf="data">{{ data.employee.name }}</div>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'learn.type' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.type"><mat-option *ngFor="let t of types" [value]="t">{{ ('learn.recordTypes.' + t) | translate }}</mat-option></mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'learn.catalogCourse' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.courseId"><mat-option [value]="null">—</mat-option><mat-option *ngFor="let c of courses" [value]="c.id">{{ c.code }} · {{ c.title }}</mat-option></mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic" *ngIf="!v.courseId"><mat-label>{{ 'learn.title' | translate }}</mat-label><input matInput [(ngModel)]="v.title" maxlength="250" /></mat-form-field>
      <div class="grid-4 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.completedOn' | translate }}</mat-label><input matInput type="date" [(ngModel)]="v.completedOn" [max]="today" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.hours' | translate }}</mat-label><input matInput type="number" min="0" [(ngModel)]="v.hours" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.score' | translate }}</mat-label><input matInput type="number" min="0" max="100" [(ngModel)]="v.score" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.validUntil' | translate }}</mat-label><input matInput type="date" [(ngModel)]="v.expiresOn" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" style="grid-column: span 2"><mat-label>{{ 'learn.provider' | translate }}</mat-label><input matInput [(ngModel)]="v.provider" maxlength="150" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" style="grid-column: span 2"><mat-label>{{ 'learn.certificateNo' | translate }}</mat-label><input matInput [(ngModel)]="v.certificateNumber" maxlength="100" /></mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic"><mat-label>{{ 'perf.notes' | translate }}</mat-label><textarea matInput rows="2" [(ngModel)]="v.notes" maxlength="1000"></textarea></mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="saving || !userId">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class RecordDialogComponent implements OnInit {
  readonly types = RECORD_TYPES;
  readonly today = todayYmd();
  courses: Course[] = [];
  userId: number | null;
  v: any;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<RecordDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: LearningRecord | null) {
    const r = data;
    this.userId = r?.employee.id ?? null;
    this.v = {
      type: r?.type ?? 'ExternalTraining', courseId: r?.courseId ?? null, title: r?.title ?? '', completedOn: r ? ymd(r.completedOn) : todayYmd(), hours: r?.hours ?? 0,
      score: r?.score ?? null, expiresOn: r ? ymd(r.expiresOn) : '', provider: r?.provider ?? '', certificateNumber: r?.certificateNumber ?? '', notes: r?.notes ?? '',
    };
  }
  ngOnInit(): void {
    this.http.GET(LearningController.courses, [{ key: 'manage', value: true }]).subscribe((r) => (this.courses = listOf<Course>(r)));
  }
  save(): void {
    const n = (x: any) => (x === '' || x == null ? null : +x);
    this.saving = true;
    const body = { ...this.v, id: this.data?.id ?? 0, userId: this.userId, hours: +this.v.hours || 0, score: n(this.v.score), expiresOn: this.v.expiresOn || null,
      title: this.v.courseId ? null : this.v.title };
    this.http.POST(LearningController.saveRecord, body).subscribe((r) => { this.saving = false; if (this.alert.fromResponse(withDetails(r))) this.ref.close(true); });
  }
}

/** E-learning completions from Excel: template, check, import (valid rows; already recorded ones are skipped). */
@Component({
  selector: 'app-import-completions-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'learn.importCompletions' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <ol style="line-height: 2.1; padding-inline-start: 20px; margin: 0 0 12px">
        <li>{{ 'learn.import1' | translate }} <button mat-stroked-button (click)="template()" [disabled]="busy"><mat-icon>download</mat-icon>{{ 'records.import.template' | translate }}</button></li>
        <li>{{ 'learn.import2' | translate }}</li>
        <li>{{ 'learn.import3' | translate }}</li>
      </ol>
      <div class="note"><mat-icon>api</mat-icon>{{ 'learn.importApi' | translate }} <code dir="ltr">POST /api/v1/Learning/completions</code></div>
      <div class="d-flex align-items-center gap-12 m-t-12">
        <span *ngIf="file"><mat-icon class="tiny-ic">upload_file</mat-icon>{{ file.name }}</span>
        <span *ngIf="!file" class="muted-text">{{ 'records.import.noFile' | translate }}</span>
        <button mat-stroked-button (click)="input.click()" [disabled]="busy">{{ 'records.chooseFile' | translate }}</button>
        <input #input type="file" hidden accept=".xlsx" (change)="file = input.files?.[0] || null; result = null; input.value = ''" />
      </div>
      <mat-progress-bar mode="indeterminate" *ngIf="busy" class="m-t-12"></mat-progress-bar>
      <ng-container *ngIf="result">
        <div class="tiles compact m-t-12">
          <div class="tile t-success"><span class="v">{{ result.imported }}</span><span class="l">{{ (result.applied ? 'learn.imported' : 'learn.toImport') | translate }}</span></div>
          <div class="tile"><span class="v">{{ result.skipped }}</span><span class="l">{{ 'learn.alreadyRecorded' | translate }}</span></div>
          <div class="tile t-danger"><span class="v">{{ result.failed }}</span><span class="l">{{ 'learn.withErrors' | translate }}</span></div>
        </div>
        <table class="lines" *ngIf="errorRows.length">
          <thead><tr><th>{{ 'records.import.row' | translate }}</th><th>{{ 'records.employee' | translate }}</th><th>{{ 'learn.course' | translate }}</th><th>{{ 'records.import.errors' | translate }}</th></tr></thead>
          <tbody><tr *ngFor="let r of errorRows"><td dir="ltr">{{ r.row }}</td><td dir="ltr">{{ r.employeeCode }}</td><td dir="ltr">{{ r.courseCode }}</td><td class="danger-text"><div *ngFor="let e of r.errors" dir="ltr">{{ e }}</div></td></tr></tbody>
        </table>
      </ng-container>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close(!!result?.applied)">{{ 'actions.close' | translate }}</button>
      <button mat-stroked-button (click)="send(false)" [disabled]="!file || busy || result?.applied">{{ 'records.import.check' | translate }}</button>
      <button mat-flat-button color="primary" (click)="send(true)" [disabled]="!file || busy || !result || result.applied || !result.imported">{{ 'records.import.import' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class ImportCompletionsDialogComponent {
  file: File | null = null;
  result: ImportResult | null = null;
  busy = false;
  constructor(private http: HttpService, private alert: AlertService, public ref: MatDialogRef<ImportCompletionsDialogComponent>) {}
  get errorRows() {
    return (this.result?.rows ?? []).filter((r) => r.errors?.length);
  }
  template(): void {
    this.busy = true;
    this.http.GETFile(LearningController.importTemplate).subscribe({
      next: (b) => { this.busy = false; saveBlob(b, 'learning-completions.xlsx'); },
      error: () => { this.busy = false; this.alert.error('records.fileNotAvailable'); },
    });
  }
  send(apply: boolean): void {
    if (!this.file) return;
    const fd = new FormData();
    fd.append('file', this.file, this.file.name);
    fd.append('apply', String(apply));
    this.busy = true;
    this.http.POST(LearningController.importCompletions, fd, [], true).subscribe((res: any) => {
      this.busy = false;
      if (!res?.data?.rows) { this.alert.fromResponse(res); return; }
      this.result = res.data;
      if (this.result?.applied) this.alert.success('learn.importDone', { n: this.result.imported });
    });
  }
}
