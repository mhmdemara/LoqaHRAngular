import { Component, EventEmitter, Inject, Input, OnInit, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { LearningController } from 'src/base/APIs/LearningController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfNoteDialogComponent } from './perf-shared.component';
import {
  ACTIVITY_TYPES, Competency, CompetencyGap, EmployeeCompetencies, Idp, IdpActivityType, IdpItem, IdpItemStatus, IdpStatus, JobProfile,
  PerfPerson, listOf, withDetails, ymd,
} from './performance.models';

/**
 * Individual development plans.
 *   /performance/my-idp    my plans (create, send for approval, track activities)
 *   /performance/idps      my team's plans (HR: everyone): approve, follow, create for an employee
 */
@Component({
  selector: 'app-idps',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <ng-container *ngIf="team">
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
              <mat-label>{{ 'records.status' | translate }}</mat-label>
              <mat-select [(ngModel)]="status" (selectionChange)="load()">
                <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
                <mat-option *ngFor="let s of statuses" [value]="s">{{ ('perf.status.' + s) | translate }}</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
              <mat-label>{{ 'perf.searchEmployee' | translate }}</mat-label>
              <mat-icon matPrefix>search</mat-icon>
              <input matInput [(ngModel)]="search" (keyup.enter)="load()" />
            </mat-form-field>
          </ng-container>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" type="button" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'perf.newIdp' | translate }}</button>
        </div>
        <div class="note" *ngIf="!team"><mat-icon>info</mat-icon>{{ 'perf.myIdpHint' | translate }}</div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="rows.length; else none">
          <div class="card" *ngFor="let p of rows">
            <div class="c-top">
              <span class="c-title">{{ team ? p.employee.name : p.title }}</span>
              <app-perf-status [s]="p.status"></app-perf-status>
            </div>
            <div class="c-meta">
              <ng-container *ngIf="team">{{ p.title }} · </ng-container>{{ p.startDate | date: 'yyyy-MM-dd' }} → {{ p.endDate | date: 'yyyy-MM-dd' }}
              <ng-container *ngIf="p.targetJobTitle"> · <mat-icon class="tiny-ic">trending_up</mat-icon>{{ p.targetJobTitle }}</ng-container>
            </div>
            <app-perf-meter [value]="p.progress"></app-perf-meter>
            <div class="c-meta">{{ 'perf.activitiesDone' | translate: { done: p.itemsDone, n: p.itemsCount } }}</div>
            <div class="c-actions">
              <button mat-flat-button color="primary" *ngIf="p.canApprove" (click)="open(p)">{{ 'perf.review' | translate }}</button>
              <button mat-stroked-button *ngIf="!p.canApprove" (click)="open(p)">{{ 'actions.view' | translate }}</button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ (team ? 'perf.noTeamIdps' : 'perf.noIdps') | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class IdpsComponent implements OnInit {
  readonly statuses: IdpStatus[] = ['Draft', 'Submitted', 'Approved', 'Returned', 'Completed', 'Cancelled'];
  team = false;
  rows: Idp[] = [];
  status: IdpStatus | '' = '';
  search = '';
  loading = false;

  constructor(private http: HttpService, private dialog: MatDialog, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.team = this.route.snapshot.data['mode'] === 'team';
    this.load();
  }

  load(): void {
    const params: any[] = [];
    if (this.status) params.push({ key: 'status', value: this.status });
    if (this.search.trim()) params.push({ key: 'search', value: this.search.trim() });
    this.loading = true;
    this.http.GET(this.team ? PerformanceController.teamIdps : PerformanceController.myIdps, this.team ? params : []).subscribe((r) => {
      this.loading = false;
      this.rows = listOf<Idp>(r);
    });
  }

  edit(idp: Idp | null): void {
    this.dialog
      .open(IdpDialogComponent, { data: { idp, forTeam: this.team }, width: '960px', maxWidth: '96vw' })
      .afterClosed()
      .subscribe((id) => {
        if (!id) return;
        this.load();
        this.open({ id } as Idp);
      });
  }

  open(p: Idp): void {
    this.dialog
      .open(IdpDetailDialogComponent, { data: { id: p.id }, width: '900px', maxWidth: '96vw' })
      .afterClosed()
      .subscribe((r) => {
        if (r && typeof r === 'object') this.edit(r);
        else this.load();
      });
  }
}

/** A plan with its activities and the caller's actions. Emits the plan to edit, or nothing to reload. */
@Component({
  selector: 'app-idp-view',
  template: `
    <div class="perf-head">
      <div>
        <div class="who">{{ idp.title }}</div>
        <div class="muted-text small">
          {{ idp.employee.name }} · {{ idp.startDate | date: 'yyyy-MM-dd' }} → {{ idp.endDate | date: 'yyyy-MM-dd' }}
          <ng-container *ngIf="idp.managerName"> · {{ 'perf.manager' | translate }}: {{ idp.managerName }}</ng-container>
        </div>
      </div>
      <app-perf-status [s]="idp.status"></app-perf-status>
      <span class="spacer"></span>
      <app-perf-meter [value]="idp.progress" style="width: 200px"></app-perf-meter>
    </div>
    <div class="callout warn" *ngIf="idp.status === 'Returned' && idp.returnNote"><b>{{ 'perf.returnedNote' | translate }}</b>{{ idp.returnNote }}</div>
    <div class="callout" *ngIf="idp.careerAspiration || idp.targetJobTitle">
      <b>{{ 'perf.careerAspiration' | translate }}<ng-container *ngIf="idp.targetJobTitle"> · {{ idp.targetJobTitle }}</ng-container></b>{{ idp.careerAspiration }}
    </div>

    <table class="lines m-b-12">
      <thead>
        <tr>
          <th>{{ 'perf.activity' | translate }}</th>
          <th>{{ 'perf.competency' | translate }}</th>
          <th>{{ 'perf.due' | translate }}</th>
          <th>{{ 'perf.progress' | translate }}</th>
          <th>{{ 'records.status' | translate }}</th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let i of idp.items">
          <td>
            <b>{{ i.title }}</b> <small class="muted-text">· {{ ('perf.activityType.' + i.activityType) | translate }}<ng-container *ngIf="i.mentorName"> · {{ i.mentorName }}</ng-container></small>
            <div class="small" *ngIf="i.courseId">
              <mat-icon class="tiny-ic">menu_book</mat-icon>{{ i.courseTitle }}
              <a mat-button color="primary" *ngIf="idp.isMine && idp.canUpdateItems && i.status !== 'Done' && i.status !== 'Cancelled'"
                 routerLink="/learning/catalog" [queryParams]="{ course: i.courseId, idpItem: i.id }">{{ 'perf.enrollCourse' | translate }}</a>
            </div>
            <div class="small muted-text" *ngIf="i.description">{{ i.description }}</div>
            <div class="small" *ngIf="i.note">{{ i.note }}</div>
          </td>
          <td class="small">{{ i.competencyName }}<span *ngIf="i.targetLevel" dir="ltr"> ({{ i.currentLevel ?? '?' }} → {{ i.targetLevel }})</span></td>
          <td class="small">{{ i.dueDate | date: 'yyyy-MM-dd' }}</td>
          <td style="min-width: 130px"><app-perf-meter [value]="i.progress"></app-perf-meter></td>
          <td>
            <mat-form-field appearance="outline" subscriptSizing="dynamic" style="width: 150px" *ngIf="idp.canUpdateItems && i.status !== 'Cancelled'; else st">
              <mat-select [ngModel]="i.status" (selectionChange)="updateItem(i, $event.value)">
                <mat-option *ngFor="let s of itemStatuses" [value]="s" [disabled]="s === 'Cancelled' && idp.isMine">{{ ('perf.status.' + s) | translate }}</mat-option>
              </mat-select>
            </mat-form-field>
            <ng-template #st><app-perf-status [s]="i.status"></app-perf-status></ng-template>
          </td>
        </tr>
      </tbody>
    </table>

    <div class="g-actions">
      <button mat-stroked-button *ngIf="idp.canEdit" (click)="changed.emit(idp)"><mat-icon>edit</mat-icon>{{ 'actions.edit' | translate }}</button>
      <button mat-flat-button color="primary" *ngIf="idp.canSubmit" (click)="submit()"><mat-icon>send</mat-icon>{{ 'perf.sendForApproval' | translate }}</button>
      <ng-container *ngIf="idp.canApprove">
        <button mat-flat-button color="primary" (click)="decide(true)"><mat-icon>check</mat-icon>{{ 'perf.approve' | translate }}</button>
        <button mat-stroked-button *ngIf="idp.status === 'Submitted'" (click)="decide(false)"><mat-icon>undo</mat-icon>{{ 'perf.return' | translate }}</button>
      </ng-container>
      <button mat-button color="warn" *ngIf="!idp.isMine && idp.canEdit && idp.status !== 'Draft'" (click)="cancel()"><mat-icon>block</mat-icon>{{ 'perf.cancelPlan' | translate }}</button>
    </div>
  `,
  styleUrls: ['./performance.scss'],
})
export class IdpViewComponent {
  readonly itemStatuses: IdpItemStatus[] = ['NotStarted', 'InProgress', 'Done', 'Cancelled'];
  @Input({ required: true }) idp!: Idp;
  @Output() changed = new EventEmitter<Idp | void>();

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  updateItem(i: IdpItem, status: IdpItemStatus): void {
    const progress = status === 'InProgress' ? Math.max(i.progress, 50) : i.progress;
    this.http.POST(PerformanceController.idpItemProgress, { itemId: i.id, status, progress, note: null }).subscribe((r) => {
      this.alert.fromResponse(r);
      this.changed.emit();
    });
  }

  async submit(): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmSubmitIdp'))) return;
    this.http.POST(PerformanceController.submitIdp, this.idp.id).subscribe((r) => this.alert.fromResponse(r, 'perf.planSent') && this.changed.emit());
  }

  decide(approve: boolean): void {
    const send = (note: string | null) =>
      this.http.POST(PerformanceController.decideIdp, { idpId: this.idp.id, approve, note })
        .subscribe((r) => this.alert.fromResponse(r, approve ? 'perf.planApproved' : 'perf.planReturned') && this.changed.emit());
    if (approve) {
      send(null);
      return;
    }
    this.dialog.open(PerfNoteDialogComponent, { data: { title: 'perf.returnTitle', label: 'perf.returnNote', required: true, confirm: 'perf.return' }, width: '520px' })
      .afterClosed().subscribe((note) => note && send(note));
  }

  async cancel(): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmCancelIdp', {}, 'actions.confirm', true))) return;
    this.http.POST(PerformanceController.cancelIdp, this.idp.id).subscribe((r) => this.alert.fromResponse(r) && this.changed.emit());
  }
}

@Component({
  selector: 'app-idp-detail-dialog',
  template: `
    <mat-dialog-content>
      <mat-progress-bar mode="indeterminate" *ngIf="!idp"></mat-progress-bar>
      <app-idp-view *ngIf="idp" [idp]="idp" (changed)="onChange($event)"></app-idp-view>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button></mat-dialog-actions>
  `,
})
export class IdpDetailDialogComponent implements OnInit {
  idp: Idp | null = null;
  constructor(private http: HttpService, private ref: MatDialogRef<IdpDetailDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: { id: number }) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.http.GET(PerformanceController.idp, [{ key: 'id', value: this.data.id }]).subscribe((r) => (this.idp = r?.isSuccess ? r.data : null));
  }
  onChange(edit: Idp | void): void {
    if (edit) this.ref.close(edit);
    else this.load();
  }
}

interface ItemEdit {
  id: number;
  courseId: number | null;
  competencyId: number | null;
  currentLevel: number | null;
  targetLevel: number | null;
  activityType: IdpActivityType;
  title: string;
  description: string;
  dueDate: string;
}

/** Create / edit a plan. "Add the gaps" fills one line per competency below the level the job needs. Closes with the id. */
@Component({
  selector: 'app-idp-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.idp ? 'perf.editIdp' : 'perf.newIdp') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-perf-person-picker *ngIf="data.forTeam && !data.idp" (picked)="pick($event)"></app-perf-person-picker>
      <div class="worker m-b-12" *ngIf="data.idp && !data.idp.isMine">{{ data.idp.employee.name }}</div>
      <div class="grid-4 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" style="grid-column: span 2">
          <mat-label>{{ 'perf.planTitle' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.title" maxlength="150" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.startDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.startDate" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.endDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.endDate" [min]="v.startDate" required />
        </mat-form-field>
      </div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.targetJob' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.targetJobPositionId">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let j of jobs" [value]="j.jobPositionId">{{ j.title }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.careerAspiration' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.careerAspiration" maxlength="1000" />
        </mat-form-field>
      </div>

      <div class="d-flex align-items-center gap-8 flex-wrap">
        <div class="section-label">{{ 'perf.activities' | translate }}</div>
        <span class="spacer" style="flex: 1"></span>
        <button mat-stroked-button type="button" (click)="addGaps()" [disabled]="!gaps.length" [matTooltip]="'perf.addGapsHint' | translate">
          <mat-icon>auto_fix_high</mat-icon>{{ 'perf.addGaps' | translate: { n: gaps.length } }}
        </button>
      </div>
      <table class="lines">
        <thead>
          <tr>
            <th>{{ 'perf.activity' | translate }}</th>
            <th>{{ 'perf.type' | translate }}</th>
            <th>{{ 'perf.competency' | translate }}</th>
            <th>{{ 'perf.levels' | translate }}</th>
            <th>{{ 'perf.due' | translate }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let i of items; let k = index">
            <td style="min-width: 200px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput [(ngModel)]="i.title" maxlength="250" /></mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 m-t-8" *ngIf="i.activityType === 'Course' && courses.length">
                <mat-label>{{ 'perf.catalogCourse' | translate }}</mat-label>
                <mat-select [(ngModel)]="i.courseId" (selectionChange)="pickCourse(i)">
                  <mat-option [value]="null">—</mat-option>
                  <mat-option *ngFor="let c of courses" [value]="c.id">{{ c.title }}</mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td style="width: 140px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="i.activityType"><mat-option *ngFor="let a of activityTypes" [value]="a">{{ ('perf.activityType.' + a) | translate }}</mat-option></mat-select>
              </mat-form-field>
            </td>
            <td style="width: 170px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="i.competencyId">
                  <mat-option [value]="null">—</mat-option>
                  <mat-option *ngFor="let c of competencies" [value]="c.id">{{ c.name }}</mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td style="width: 140px">
              <div class="d-flex gap-4 align-items-center" *ngIf="i.competencyId">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="width: 60px">
                  <mat-select [(ngModel)]="i.currentLevel"><mat-option [value]="null">?</mat-option><mat-option *ngFor="let l of levels" [value]="l">{{ l }}</mat-option></mat-select>
                </mat-form-field>
                <span>→</span>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="width: 60px">
                  <mat-select [(ngModel)]="i.targetLevel"><mat-option [value]="null">?</mat-option><mat-option *ngFor="let l of levels" [value]="l">{{ l }}</mat-option></mat-select>
                </mat-form-field>
              </div>
            </td>
            <td style="width: 150px"><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput type="date" [(ngModel)]="i.dueDate" [min]="v.startDate" [max]="v.endDate" /></mat-form-field></td>
            <td class="act"><button mat-icon-button type="button" (click)="items.splice(k, 1)"><mat-icon>delete_outline</mat-icon></button></td>
          </tr>
        </tbody>
      </table>
      <button mat-stroked-button type="button" class="m-t-8" (click)="addItem()"><mat-icon>add</mat-icon>{{ 'perf.addActivity' | translate }}</button>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class IdpDialogComponent implements OnInit {
  readonly activityTypes = ACTIVITY_TYPES;
  readonly levels = [1, 2, 3, 4, 5];
  userId: number | null = null;
  competencies: Competency[] = [];
  courses: { id: number; title: string; competencies: { competencyId: number; level: number }[] }[] = [];
  jobs: JobProfile[] = [];
  gaps: CompetencyGap[] = [];
  items: ItemEdit[] = [];
  v: any;
  error = '';
  saving = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<IdpDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { idp: Idp | null; forTeam: boolean }
  ) {
    const p = data.idp;
    const y = new Date().getFullYear();
    this.userId = p?.employee.id ?? (data.forTeam ? null : 0);
    this.v = {
      title: p?.title ?? `${y}`,
      startDate: p ? ymd(p.startDate) : `${y}-01-01`,
      endDate: p ? ymd(p.endDate) : `${y}-12-31`,
      careerAspiration: p?.careerAspiration ?? '',
      targetJobPositionId: p?.targetJobPositionId ?? null,
    };
    this.items = (p?.items ?? []).map((i) => ({
      id: i.id, courseId: i.courseId ?? null, competencyId: i.competencyId ?? null, currentLevel: i.currentLevel ?? null, targetLevel: i.targetLevel ?? null,
      activityType: i.activityType, title: i.title, description: i.description ?? '', dueDate: ymd(i.dueDate),
    }));
    if (!this.items.length) this.addItem();
  }

  ngOnInit(): void {
    this.http.GET(PerformanceController.competencies).subscribe((r) => (this.competencies = listOf<Competency>(r).filter((c) => c.isActive)));
    this.http.GET(PerformanceController.jobProfiles).subscribe((r) => (this.jobs = listOf<JobProfile>(r)));
    this.http.GET(LearningController.courses).subscribe((r) => (this.courses = listOf<any>(r)));
    if (this.userId !== null) this.loadGaps();
  }

  pick(p: PerfPerson | null): void {
    this.userId = p?.id ?? null;
    this.gaps = [];
    if (this.userId) this.loadGaps();
  }

  private loadGaps(): void {
    this.http.GET(PerformanceController.employeeCompetencies, this.userId ? [{ key: 'userId', value: this.userId }] : []).subscribe((r) => {
      const d: EmployeeCompetencies | null = r?.isSuccess ? r.data : null;
      this.gaps = (d?.competencies ?? []).filter((c) => c.gap > 0);
    });
  }

  /** a catalog course fills the title and, when empty, the competency it develops */
  pickCourse(i: ItemEdit): void {
    const c = this.courses.find((x) => x.id === i.courseId);
    if (!c) return;
    if (!i.title.trim()) i.title = c.title;
    if (!i.competencyId && c.competencies?.length) {
      i.competencyId = c.competencies[0].competencyId;
      i.targetLevel ??= c.competencies[0].level;
    }
  }

  /** a course of the catalog that develops this competency (highest level first) */
  private courseFor(competencyId: number): number | null {
    const hits = this.courses.filter((c) => c.competencies?.some((x) => x.competencyId === competencyId));
    hits.sort((a, b) => Math.max(...b.competencies.map((x) => x.level)) - Math.max(...a.competencies.map((x) => x.level)));
    return hits[0]?.id ?? null;
  }

  addItem(): void {
    this.items.push({ id: 0, courseId: null, competencyId: null, currentLevel: null, targetLevel: null, activityType: 'Course', title: '', description: '', dueDate: '' });
  }

  /** one line per competency gap not in the plan yet */
  addGaps(): void {
    for (const g of this.gaps) {
      if (this.items.some((i) => i.competencyId === g.competencyId)) continue;
      const empty = this.items.find((i) => !i.title.trim() && !i.competencyId);
      const row: ItemEdit = empty ?? { id: 0, courseId: null, competencyId: null, currentLevel: null, targetLevel: null, activityType: 'Course', title: '', description: '', dueDate: '' };
      row.competencyId = g.competencyId;
      row.currentLevel = g.currentLevel ?? null;
      row.targetLevel = g.requiredLevel ?? null;
      row.title = row.title || g.competencyName;
      row.courseId = row.courseId ?? this.courseFor(g.competencyId);
      if (!empty) this.items.push(row);
    }
  }

  save(): void {
    this.error = '';
    const rows = this.items.filter((i) => i.title.trim());
    if (this.data.forTeam && !this.data.idp && !this.userId) this.error = 'records.pickEmployee';
    else if (!this.v.title?.trim()) this.error = 'perf.titleRequired';
    else if (!this.v.startDate || !this.v.endDate || this.v.endDate <= this.v.startDate) this.error = 'perf.datesRequired';
    else if (!rows.length) this.error = 'perf.activityRequired';
    else if (rows.some((i) => i.targetLevel && i.currentLevel && i.targetLevel <= i.currentLevel)) this.error = 'perf.targetAboveCurrent';
    if (this.error) return;
    const body = {
      id: this.data.idp?.id ?? 0,
      userId: this.data.forTeam ? this.userId : null,
      title: this.v.title.trim(),
      startDate: this.v.startDate,
      endDate: this.v.endDate,
      careerAspiration: this.v.careerAspiration?.trim() || null,
      targetJobPositionId: this.v.targetJobPositionId,
      items: rows.map((i) => ({
        id: i.id, courseId: i.activityType === 'Course' ? i.courseId : null, competencyId: i.competencyId, currentLevel: i.competencyId ? i.currentLevel : null, targetLevel: i.competencyId ? i.targetLevel : null,
        activityType: i.activityType, title: i.title.trim(), description: i.description?.trim() || null, dueDate: i.dueDate || null, status: 'NotStarted', progress: 0,
      })),
    };
    this.saving = true;
    this.http.POST(PerformanceController.saveIdp, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(r.data);
    });
  }
}
