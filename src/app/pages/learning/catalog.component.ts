import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { LearningController } from 'src/base/APIs/LearningController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfNoteDialogComponent } from '../performance/perf-shared.component';
import { listOf, withDetails } from '../performance/performance.models';
import { Course, DELIVERIES, Enrollment, Lookup, MyLearning, Session } from './learning.models';

/** /learning/catalog — courses with their next sessions; employees request a seat (?course=id opens one). */
@Component({
  selector: 'app-learning-catalog',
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
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'learn.category' | translate }}</mat-label>
            <mat-select [(ngModel)]="categoryId" (selectionChange)="load()">
              <mat-option [value]="null">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let c of categories" [value]="c.id">{{ c.name }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'learn.delivery' | translate }}</mat-label>
            <mat-select [(ngModel)]="delivery">
              <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let d of deliveries" [value]="d">{{ ('learn.deliveries.' + d) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-slide-toggle [(ngModel)]="withSessions" color="primary">{{ 'learn.withSessions' | translate }}</mat-slide-toggle>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let c of rows">
            <div class="c-top">
              <span class="c-title">{{ c.title }}</span>
              <span class="pst bad" *ngIf="c.isMandatoryForMe">{{ 'learn.mandatory' | translate }}</span>
            </div>
            <div class="c-meta">
              <span dir="ltr">{{ c.code }}</span> · {{ ('learn.deliveries.' + c.delivery) | translate }} · {{ 'learn.hoursN' | translate: { n: c.durationHours } }}
              <ng-container *ngIf="c.categoryName"> · {{ c.categoryName }}</ng-container>
            </div>
            <div class="c-meta small" *ngIf="c.description">{{ c.description.length > 160 ? (c.description | slice: 0 : 160) + '…' : c.description }}</div>
            <div class="c-meta">
              <ng-container *ngIf="c.delivery !== 'ELearning'">{{ 'learn.upcomingN' | translate: { n: c.upcomingSessions } }}</ng-container>
              <ng-container *ngIf="c.averageRating"> · ★ <span dir="ltr">{{ c.averageRating }}</span></ng-container>
            </div>
            <div class="c-actions">
              <app-perf-status *ngIf="c.myStatus" [s]="c.myStatus" prefix="learn.status"></app-perf-status>
              <span class="spacer" style="flex: 1"></span>
              <button mat-flat-button color="primary" (click)="open(c)">{{ 'learn.details' | translate }}</button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'learn.noCourses' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class CatalogComponent implements OnInit {
  readonly deliveries = DELIVERIES;
  all: Course[] = [];
  categories: Lookup[] = [];
  search = '';
  categoryId: number | null = null;
  delivery = '';
  withSessions = false;
  loading = false;

  constructor(private http: HttpService, private dialog: MatDialog, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.http.GET(LearningController.categories).subscribe((r) => (this.categories = listOf<Lookup>(r)));
    this.load();
    const id = +(this.route.snapshot.queryParamMap.get('course') ?? 0);
    const idpItemId = +(this.route.snapshot.queryParamMap.get('idpItem') ?? 0) || undefined;
    if (id) this.open({ id } as Course, idpItemId);
  }

  get rows(): Course[] {
    return this.all.filter((c) => (!this.delivery || c.delivery === this.delivery) && (!this.withSessions || c.upcomingSessions > 0 || c.delivery === 'ELearning'));
  }

  load(): void {
    const params: any[] = [];
    if (this.search.trim()) params.push({ key: 'search', value: this.search.trim() });
    if (this.categoryId) params.push({ key: 'categoryId', value: this.categoryId });
    this.loading = true;
    this.http.GET(LearningController.courses, params).subscribe((r) => {
      this.loading = false;
      this.all = listOf<Course>(r);
    });
  }

  open(c: Course, idpItemId?: number): void {
    this.dialog.open(CourseDetailDialogComponent, { data: { id: c.id, idpItemId }, width: '820px', maxWidth: '95vw' }).afterClosed().subscribe((changed) => changed && this.load());
  }
}

/** A course with its sessions: request a seat (or start a self-paced e-learning course). */
@Component({
  selector: 'app-course-detail-dialog',
  template: `
    <h2 mat-dialog-title>{{ c?.title }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-progress-bar mode="indeterminate" *ngIf="!c"></mat-progress-bar>
      <ng-container *ngIf="c">
        <div class="c-meta muted-text m-b-12">
          <span dir="ltr">{{ c.code }}</span> · {{ ('learn.deliveries.' + c.delivery) | translate }} · {{ 'learn.hoursN' | translate: { n: c.durationHours } }}
          · {{ (c.provider === 'External' ? (c.providerName || ('learn.external' | translate)) : ('learn.internal' | translate)) }}
          <ng-container *ngIf="c.validityMonths"> · {{ 'learn.validFor' | translate: { n: c.validityMonths } }}</ng-container>
        </div>
        <div class="callout warn" *ngIf="c.isMandatoryForMe"><b>{{ 'learn.mandatory' | translate }}</b>{{ 'learn.mandatoryHint' | translate }}</div>
        <div class="pre m-b-12" *ngIf="c.description">{{ c.description }}</div>
        <div *ngIf="c.competencies.length" class="m-b-12">
          <b class="small">{{ 'learn.develops' | translate }}</b>
          <div class="small"><span *ngFor="let x of c.competencies; let last = last">{{ x.competencyName }} <span dir="ltr">({{ x.level }})</span><ng-container *ngIf="!last"> · </ng-container></span></div>
        </div>
        <a mat-stroked-button *ngIf="c.url && c.delivery === 'ELearning'" [href]="c.url" target="_blank" rel="noopener" class="m-b-12">
          <mat-icon>open_in_new</mat-icon>{{ 'learn.openPlatform' | translate }}
        </a>

        <ng-container *ngIf="c.delivery !== 'ELearning'">
          <div class="section-label">{{ 'learn.sessions' | translate }}</div>
          <table class="lines" *ngIf="sessions.length; else noSessions">
            <thead><tr><th>{{ 'learn.dates' | translate }}</th><th>{{ 'learn.place' | translate }}</th><th>{{ 'learn.seats' | translate }}</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let s of sessions">
                <td><span class="nowrap">{{ s.startDate | date: 'yyyy-MM-dd' }}</span><ng-container *ngIf="s.endDate !== s.startDate"> → <span class="nowrap">{{ s.endDate | date: 'yyyy-MM-dd' }}</span></ng-container>
                  <small class="muted-text d-block" *ngIf="s.enrollmentDeadline">{{ 'learn.requestBy' | translate }} {{ s.enrollmentDeadline | date: 'yyyy-MM-dd' }}</small></td>
                <td class="small">{{ s.location || (s.onlineLink ? ('learn.deliveries.Online' | translate) : '—') }}<small class="muted-text d-block" *ngIf="s.instructor">{{ s.instructor }}</small></td>
                <td dir="ltr">{{ s.capacity ? s.enrolled + ' / ' + s.capacity : s.enrolled }}</td>
                <td class="act">
                  <app-perf-status *ngIf="s.myStatus" [s]="s.myStatus" prefix="learn.status"></app-perf-status>
                  <button mat-flat-button color="primary" *ngIf="s.canRequest" (click)="request(s.id)">{{ 'learn.request' | translate }}</button>
                  <span class="muted-text small" *ngIf="!s.canRequest && !s.myStatus">{{ (s.seatsLeft === 0 ? 'learn.full' : 'learn.closed') | translate }}</span>
                </td>
              </tr>
            </tbody>
          </table>
          <ng-template #noSessions><div class="empty">{{ 'learn.noSessions' | translate }}</div></ng-template>
        </ng-container>
        <div *ngIf="c.delivery === 'ELearning'" class="g-actions">
          <app-perf-status *ngIf="c.myStatus" [s]="c.myStatus" prefix="learn.status"></app-perf-status>
          <button mat-flat-button color="primary" *ngIf="c.selfEnroll && (!c.myStatus || ['Completed','Cancelled','Rejected','NoShow','Failed'].includes(c.myStatus))" (click)="request(null)">
            {{ 'learn.requestELearning' | translate }}
          </button>
        </div>
        <div class="note m-t-12" *ngIf="!c.selfEnroll"><mat-icon>info</mat-icon>{{ 'learn.assignedOnly' | translate }}</div>
      </ng-container>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button [mat-dialog-close]="changed">{{ 'actions.close' | translate }}</button></mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class CourseDetailDialogComponent implements OnInit {
  c: Course | null = null;
  sessions: Session[] = [];
  changed = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: { id: number; idpItemId?: number }
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.http.GET(LearningController.course, [{ key: 'id', value: this.data.id }]).subscribe((r) => (this.c = r?.isSuccess ? r.data : null));
    this.http.GET(LearningController.sessions, [{ key: 'courseId', value: this.data.id }]).subscribe((r) => (this.sessions = listOf<Session>(r)));
  }

  request(sessionId: number | null): void {
    this.dialog
      .open(PerfNoteDialogComponent, { data: { title: 'learn.requestTitle', label: 'learn.why', hint: 'learn.requestHint', confirm: 'learn.request' }, width: '520px' })
      .afterClosed()
      .subscribe((reason) => {
        if (reason === undefined) return;
        const body = { courseId: this.data.id, sessionId, reason: reason || null, idpItemId: this.data.idpItemId ?? null };
        this.http.POST(LearningController.requestEnrollment, body).subscribe((r) => {
          if (!this.alert.fromResponse(withDetails(r), 'learn.requestSent')) return;
          this.changed = true;
          this.load();
        });
      });
  }
}

/** /learning/my-learning — my courses, mandatory courses, learning record and licenses. */
@Component({
  selector: 'app-my-learning',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="d">
          <div class="tiles">
            <div class="tile t-info"><span class="v">{{ active.length }}</span><span class="l">{{ 'learn.myActive' | translate }}</span></div>
            <div class="tile" [class.t-danger]="mandatoryOpen" [class.t-success]="!mandatoryOpen"><span class="v">{{ mandatoryOpen }}</span><span class="l">{{ 'learn.mandatoryOpen' | translate }}</span></div>
            <div class="tile t-success"><span class="v">{{ d.records.length }}</span><span class="l">{{ 'learn.completed' | translate }}</span></div>
            <div class="tile"><span class="v" dir="ltr">{{ d.hoursThisYear | number: '1.0-1' }}</span><span class="l">{{ 'learn.hoursThisYear' | translate }}</span></div>
          </div>
          <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms">
            <mat-tab [label]="'learn.myCourses' | translate">
              <div class="rec-toolbar m-t-12">
                <span class="spacer"></span>
                <a mat-flat-button color="primary" routerLink="/learning/catalog"><mat-icon>menu_book</mat-icon>{{ 'learn.browseCatalog' | translate }}</a>
              </div>
              <div class="cards" *ngIf="d.enrollments.length; else noEnr">
                <div class="card" *ngFor="let e of d.enrollments">
                  <div class="c-top"><span class="c-title">{{ e.courseTitle }}</span><app-perf-status [s]="e.status" prefix="learn.status"></app-perf-status></div>
                  <div class="c-meta">
                    {{ ('learn.deliveries.' + e.delivery) | translate }}
                    <ng-container *ngIf="e.sessionStart"> · <span class="nowrap">{{ e.sessionStart | date: 'yyyy-MM-dd' }}</span></ng-container>
                    <ng-container *ngIf="e.location"> · {{ e.location }}</ng-container>
                  </div>
                  <div class="c-meta" *ngIf="e.completedOn">{{ 'learn.completedOn' | translate }} {{ e.completedOn | date: 'yyyy-MM-dd' }}<ng-container *ngIf="e.score != null"> · {{ 'learn.score' | translate }} <span dir="ltr">{{ e.score }}</span></ng-container></div>
                  <div class="c-meta" *ngIf="e.feedbackRating">{{ 'learn.yourRating' | translate }}: <span class="stars">{{ stars(e.feedbackRating) }}</span></div>
                  <div class="c-actions">
                    <a mat-stroked-button *ngIf="e.onlineLink" [href]="e.onlineLink" target="_blank" rel="noopener"><mat-icon>videocam</mat-icon>{{ 'learn.join' | translate }}</a>
                    <a mat-stroked-button *ngIf="e.url && e.delivery === 'ELearning' && e.status === 'Enrolled'" [href]="e.url" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon>{{ 'learn.openPlatform' | translate }}</a>
                    <button mat-flat-button color="primary" *ngIf="!e.sessionId && e.status === 'Enrolled'" (click)="complete(e)">{{ 'learn.markCompleted' | translate }}</button>
                    <button mat-flat-button color="primary" *ngIf="e.canGiveFeedback" (click)="feedback(e)"><mat-icon>star</mat-icon>{{ 'learn.rateCourse' | translate }}</button>
                    <button mat-button color="warn" *ngIf="e.canCancel" (click)="cancel(e)">{{ 'actions.cancel' | translate }}</button>
                  </div>
                </div>
              </div>
              <ng-template #noEnr><div class="empty">{{ 'learn.noEnrollments' | translate }}</div></ng-template>
            </mat-tab>
            <mat-tab [label]="('learn.mandatoryTab' | translate) + (mandatoryOpen ? ' (' + mandatoryOpen + ')' : '')">
              <app-mandatory-table [rows]="d.mandatory" [showEmployee]="false" class="m-t-12 d-block"></app-mandatory-table>
            </mat-tab>
            <mat-tab [label]="'learn.record' | translate">
              <app-record-table [rows]="d.records" [showEmployee]="false" class="m-t-12 d-block"></app-record-table>
            </mat-tab>
            <mat-tab [label]="'learn.licenses' | translate">
              <div class="note m-t-12"><mat-icon>info</mat-icon>{{ 'learn.myLicensesHint' | translate }}</div>
              <app-license-table [rows]="d.licenses" [showEmployee]="false"></app-license-table>
            </mat-tab>
          </mat-tab-group>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class MyLearningComponent implements OnInit {
  d: MyLearning | null = null;
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.load();
  }

  get active(): Enrollment[] {
    return (this.d?.enrollments ?? []).filter((e) => e.status === 'Enrolled' || e.status === 'PendingApproval');
  }

  get mandatoryOpen(): number {
    return (this.d?.mandatory ?? []).filter((m) => m.status !== 'Completed').length;
  }

  stars(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  load(): void {
    this.loading = true;
    this.http.GET(LearningController.myLearning).subscribe((r) => {
      this.loading = false;
      this.d = r?.isSuccess ? r.data : null;
    });
  }

  async cancel(e: Enrollment): Promise<void> {
    if (!(await this.alert.confirm('learn.confirmCancel', { name: e.courseTitle }, 'actions.confirm', true))) return;
    this.http.POST(LearningController.cancelEnrollment, e.id).subscribe((r) => this.alert.fromResponse(r) && this.load());
  }

  complete(e: Enrollment): void {
    this.dialog.open(CompleteCourseDialogComponent, { data: e, width: '480px' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  feedback(e: Enrollment): void {
    this.dialog.open(CourseFeedbackDialogComponent, { data: e, width: '480px' }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

@Component({
  selector: 'app-complete-course-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'learn.markCompleted' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="section-label">{{ data.courseTitle }}</div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.completedOn' | translate }}</mat-label><input matInput type="date" [(ngModel)]="v.completedOn" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.score' | translate }}</mat-label><input matInput type="number" min="0" max="100" [(ngModel)]="v.score" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.hours' | translate }}</mat-label><input matInput type="number" min="0" [(ngModel)]="v.hours" dir="ltr" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>{{ 'learn.certificateNo' | translate }}</mat-label><input matInput [(ngModel)]="v.certificateNumber" maxlength="100" /></mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class CompleteCourseDialogComponent {
  v: any = { completedOn: new Date().toISOString().substring(0, 10), score: null, hours: null, certificateNumber: '' };
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<CompleteCourseDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: Enrollment) {}
  save(): void {
    const n = (x: any) => (x === '' || x == null ? null : +x);
    this.saving = true;
    this.http.POST(LearningController.completeSelfPaced, { enrollmentId: this.data.id, completedOn: this.v.completedOn, score: n(this.v.score), hours: n(this.v.hours), certificateNumber: this.v.certificateNumber || null })
      .subscribe((r) => {
        this.saving = false;
        if (this.alert.fromResponse(r)) this.ref.close(true);
      });
  }
}

@Component({
  selector: 'app-course-feedback-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'learn.rateCourse' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="section-label">{{ data.courseTitle }}</div>
      <div class="d-flex gap-4 m-b-12" style="font-size: 30px; cursor: pointer">
        <span *ngFor="let n of [1, 2, 3, 4, 5]" (click)="rating = n" [style.color]="n <= rating ? 'var(--brand-warning)' : 'var(--brand-border)'"
          [attr.aria-label]="n" role="button">★</span>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'learn.feedbackComment' | translate }}</mat-label>
        <textarea matInput rows="4" [(ngModel)]="comment" maxlength="2000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="!rating || saving">{{ 'actions.submit' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['../performance/performance.scss'],
})
export class CourseFeedbackDialogComponent {
  rating = 0;
  comment = '';
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<CourseFeedbackDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: Enrollment) {}
  save(): void {
    this.saving = true;
    this.http.POST(LearningController.feedback, { enrollmentId: this.data.id, rating: this.rating, comment: this.comment.trim() || null }).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(r)) this.ref.close(true);
    });
  }
}
