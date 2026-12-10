import { Component, EventEmitter, Inject, Input, OnInit, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfNoteDialogComponent } from './perf-shared.component';
import {
  PIP_DURATIONS, PerfPerson, Pip, PipCandidate, PipObjective, PipObjectiveStatus, PipReviewRating, PipSource, PipStatus,
  addDaysYmd, listOf, todayYmd, withDetails, ymd,
} from './performance.models';

/** /performance/pips — improvement plans of my team (HR: everyone) and employees with a low score. */
@Component({
  selector: 'app-pips',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms">
          <mat-tab [label]="'perf.pipList' | translate">
            <div class="rec-toolbar">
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
              <span class="spacer"></span>
              <button mat-flat-button color="primary" type="button" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'perf.newPip' | translate }}</button>
            </div>
            <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
            <div class="table-responsive" *ngIf="rows.length; else none">
              <table mat-table [dataSource]="rows" class="w-100">
                <ng-container matColumnDef="employee">
                  <th mat-header-cell *matHeaderCellDef>{{ 'records.employee' | translate }}</th>
                  <td mat-cell *matCellDef="let p"><div class="worker">{{ p.employee.name }}</div><small class="muted-text">{{ p.employee.code }} · {{ p.managerName }}</small></td>
                </ng-container>
                <ng-container matColumnDef="period">
                  <th mat-header-cell *matHeaderCellDef>{{ 'perf.period' | translate }}</th>
                  <td mat-cell *matCellDef="let p">
                    {{ p.startDate | date: 'yyyy-MM-dd' }} → {{ p.endDate | date: 'yyyy-MM-dd' }}
                    <small class="muted-text d-block">{{ 'perf.days' | translate: { n: p.durationDays } }}<ng-container *ngIf="isRunning(p)"> · {{ 'perf.daysLeft' | translate: { n: p.daysLeft } }}</ng-container></small>
                  </td>
                </ng-container>
                <ng-container matColumnDef="objectives">
                  <th mat-header-cell *matHeaderCellDef>{{ 'perf.objectives' | translate }}</th>
                  <td mat-cell *matCellDef="let p" dir="ltr">{{ p.objectivesMet }} / {{ p.objectivesCount }}</td>
                </ng-container>
                <ng-container matColumnDef="last">
                  <th mat-header-cell *matHeaderCellDef>{{ 'perf.lastReview' | translate }}</th>
                  <td mat-cell *matCellDef="let p"><app-perf-status *ngIf="p.lastRating" [s]="p.lastRating"></app-perf-status></td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>{{ 'records.status' | translate }}</th>
                  <td mat-cell *matCellDef="let p">
                    <app-perf-status [s]="p.status"></app-perf-status>
                    <small class="muted-text d-block" *ngIf="isRunning(p) && !p.acknowledgedAt">{{ 'perf.notAcknowledged' | translate }}</small>
                  </td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let p" class="t-end"><button mat-stroked-button (click)="open(p)">{{ 'actions.view' | translate }}</button></td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="cols"></tr>
                <tr mat-row *matRowDef="let row; columns: cols"></tr>
              </table>
            </div>
            <ng-template #none><div class="empty" *ngIf="!loading">{{ 'perf.noPips' | translate }}</div></ng-template>
          </mat-tab>

          <mat-tab [label]="('perf.candidates' | translate) + (candidates.length ? ' (' + candidates.length + ')' : '')">
            <div class="note m-t-12"><mat-icon>info</mat-icon>{{ 'perf.candidatesHint' | translate: { n: threshold } }}</div>
            <table class="lines" *ngIf="candidates.length; else noCand">
              <thead><tr><th>{{ 'records.employee' | translate }}</th><th>{{ 'perf.source' | translate }}</th><th>{{ 'perf.score' | translate }}</th><th></th></tr></thead>
              <tbody>
                <tr *ngFor="let c of candidates">
                  <td><b>{{ c.employee.name }}</b> <small class="muted-text">{{ c.employee.code }}</small></td>
                  <td>{{ ('perf.pipSource.' + c.source) | translate }} · {{ c.sourceName }}</td>
                  <td dir="ltr" class="danger-text">{{ c.score | number: '1.0-1' }}%</td>
                  <td class="act"><button mat-stroked-button (click)="fromCandidate(c)"><mat-icon>add</mat-icon>{{ 'perf.newPip' | translate }}</button></td>
                </tr>
              </tbody>
            </table>
            <ng-template #noCand><div class="empty">{{ 'perf.noCandidates' | translate }}</div></ng-template>
          </mat-tab>
        </mat-tab-group>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class PipsComponent implements OnInit {
  readonly cols = ['employee', 'period', 'objectives', 'last', 'status', 'actions'];
  readonly statuses: PipStatus[] = ['Draft', 'Active', 'Extended', 'Succeeded', 'Failed', 'Cancelled'];
  rows: Pip[] = [];
  candidates: PipCandidate[] = [];
  threshold = 60;
  status: PipStatus | '' = '';
  search = '';
  loading = false;

  constructor(private http: HttpService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.load();
    this.http.GET(PerformanceController.pipCandidates).subscribe((r) => {
      this.threshold = r?.data?.threshold ?? 60;
      this.candidates = r?.isSuccess ? r.data?.candidates ?? [] : [];
    });
  }

  isRunning(p: Pip): boolean {
    return p.status === 'Active' || p.status === 'Extended';
  }

  load(): void {
    const params: any[] = [];
    if (this.status) params.push({ key: 'status', value: this.status });
    if (this.search.trim()) params.push({ key: 'search', value: this.search.trim() });
    this.loading = true;
    this.http.GET(PerformanceController.pips, params).subscribe((r) => {
      this.loading = false;
      this.rows = listOf<Pip>(r);
    });
  }

  edit(pip: Pip | null, preset?: { person: PerfPerson; source: PipSource; sourceId: number; reason: string }): void {
    this.dialog
      .open(PipDialogComponent, { data: { pip, preset }, width: '780px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((id) => {
        if (!id) return;
        this.load();
        this.http.GET(PerformanceController.pip, [{ key: 'id', value: id }]).subscribe((r) => r?.isSuccess && this.open(r.data));
      });
  }

  fromCandidate(c: PipCandidate): void {
    this.edit(null, { person: c.employee, source: c.source, sourceId: c.sourceId, reason: `${c.sourceName}: ${c.score.toFixed(1)}%` });
  }

  open(p: Pip): void {
    this.dialog
      .open(PipDetailDialogComponent, { data: { id: p.id }, width: '860px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((r) => {
        if (r === 'edit') this.edit(p);
        else this.load();
      });
  }
}

/** /performance/my-pip — my improvement plans. */
@Component({
  selector: 'app-my-pips',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div *ngFor="let p of rows" class="m-b-16"><app-pip-view [pip]="p" (changed)="load()"></app-pip-view></div>
        <div class="empty" *ngIf="!loading && !rows.length">{{ 'perf.noMyPips' | translate }}</div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./performance.scss'],
})
export class MyPipsComponent implements OnInit {
  rows: Pip[] = [];
  loading = false;
  constructor(private http: HttpService) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading = true;
    this.http.GET(PerformanceController.myPips).subscribe((r) => {
      this.loading = false;
      this.rows = listOf<Pip>(r);
    });
  }
}

/** A PIP with its objectives, reviews and the actions of the caller. */
@Component({
  selector: 'app-pip-view',
  template: `
    <div class="perf-head">
      <div>
        <div class="who">{{ pip.employee.name }} <small class="muted-text">{{ pip.employee.code }}</small></div>
        <div class="muted-text small">
          {{ pip.startDate | date: 'yyyy-MM-dd' }} → {{ pip.endDate | date: 'yyyy-MM-dd' }} · {{ 'perf.days' | translate: { n: pip.durationDays } }}
          · {{ 'perf.manager' | translate }}: {{ pip.managerName }}
        </div>
      </div>
      <app-perf-status [s]="pip.status"></app-perf-status>
      <span class="spacer"></span>
      <div class="tiles compact" style="margin: 0; min-width: 240px" *ngIf="running">
        <div class="tile t-info"><span class="v">{{ pip.daysLeft }}</span><span class="l">{{ 'perf.daysLeftLabel' | translate }}</span></div>
        <div class="tile t-success"><span class="v" dir="ltr">{{ pip.objectivesMet }}/{{ pip.objectivesCount }}</span><span class="l">{{ 'perf.objectivesMet' | translate }}</span></div>
      </div>
    </div>

    <div class="callout"><b>{{ 'perf.reason' | translate }}</b>{{ pip.reason }}</div>
    <div class="callout ok" *ngIf="pip.support"><b>{{ 'perf.support' | translate }}</b>{{ pip.support }}</div>
    <div class="callout" *ngIf="pip.acknowledgedAt"><b>{{ 'perf.acknowledgedOn' | translate }} {{ pip.acknowledgedAt | date: 'yyyy-MM-dd' }}</b>{{ pip.employeeComment }}</div>
    <div class="callout" [class.ok]="pip.status === 'Succeeded'" [class.warn]="pip.status !== 'Succeeded'" *ngIf="pip.outcomeNote">
      <b>{{ 'perf.outcome' | translate }}</b>{{ pip.outcomeNote }}
    </div>

    <div class="section-label">{{ 'perf.objectives' | translate }}</div>
    <table class="lines m-b-12">
      <thead><tr><th>{{ 'perf.objective' | translate }}</th><th>{{ 'perf.successCriteria' | translate }}</th><th>{{ 'perf.due' | translate }}</th><th>{{ 'records.status' | translate }}</th></tr></thead>
      <tbody>
        <tr *ngFor="let o of pip.objectives">
          <td><b>{{ o.title }}</b><div class="small muted-text" *ngIf="o.comment">{{ o.comment }}</div></td>
          <td class="small">{{ o.successCriteria }}</td>
          <td class="small">{{ o.dueDate | date: 'yyyy-MM-dd' }}</td>
          <td><app-perf-status [s]="o.status"></app-perf-status></td>
        </tr>
      </tbody>
    </table>

    <div class="section-label" *ngIf="pip.reviews.length">{{ 'perf.followUps' | translate }}</div>
    <div class="callout" *ngFor="let r of pip.reviews">
      <b>{{ r.reviewDate | date: 'yyyy-MM-dd' }} · {{ r.byName }} · {{ ('perf.status.' + r.rating) | translate }}</b>{{ r.notes }}
    </div>

    <div class="g-actions">
      <button mat-flat-button color="primary" *ngIf="pip.isMine && running && !pip.acknowledgedAt" (click)="acknowledge()">{{ 'perf.acknowledge' | translate }}</button>
      <ng-container *ngIf="pip.canManage">
        <button mat-stroked-button *ngIf="pip.status === 'Draft'" (click)="changed.emit('edit')"><mat-icon>edit</mat-icon>{{ 'actions.edit' | translate }}</button>
        <button mat-flat-button color="primary" *ngIf="pip.status === 'Draft'" (click)="start()"><mat-icon>play_arrow</mat-icon>{{ 'perf.startPip' | translate }}</button>
        <button mat-button color="warn" *ngIf="pip.status === 'Draft'" (click)="remove()"><mat-icon>delete_outline</mat-icon>{{ 'actions.delete' | translate }}</button>
        <button mat-flat-button color="primary" *ngIf="running" (click)="review()"><mat-icon>rate_review</mat-icon>{{ 'perf.addFollowUp' | translate }}</button>
        <button mat-stroked-button *ngIf="running" (click)="close()"><mat-icon>flag</mat-icon>{{ 'perf.closePip' | translate }}</button>
        <a mat-button *ngIf="pip.status === 'Failed'" routerLink="/employee-records/actions"><mat-icon>trending_down</mat-icon>{{ 'perf.toTermination' | translate }}</a>
      </ng-container>
    </div>
  `,
  styleUrls: ['./performance.scss'],
})
export class PipViewComponent {
  @Input({ required: true }) pip!: Pip;
  /** 'edit' = open the draft editor; otherwise reload */
  @Output() changed = new EventEmitter<string | void>();

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  get running(): boolean {
    return this.pip.status === 'Active' || this.pip.status === 'Extended';
  }

  acknowledge(): void {
    this.dialog
      .open(PerfNoteDialogComponent, { data: { title: 'perf.acknowledge', label: 'perf.employeeComment', hint: 'perf.pipAcknowledgeHint', confirm: 'perf.acknowledge' }, width: '520px' })
      .afterClosed()
      .subscribe((comment) => {
        if (comment === undefined) return;
        this.http.POST(PerformanceController.acknowledgePip, { id: this.pip.id, comment: comment || null }).subscribe((r) => this.alert.fromResponse(r) && this.changed.emit());
      });
  }

  async start(): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmStartPip', { name: this.pip.employee.name }))) return;
    this.http.POST(PerformanceController.startPip, this.pip.id).subscribe((r) => this.alert.fromResponse(r, 'perf.pipStarted') && this.changed.emit());
  }

  async remove(): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmDeletePip', {}, 'actions.delete', true))) return;
    this.http.POST(PerformanceController.deletePip, this.pip.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.changed.emit('deleted'));
  }

  review(): void {
    this.dialog.open(PipReviewDialogComponent, { data: { pip: this.pip }, width: '760px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.changed.emit());
  }

  close(): void {
    this.dialog.open(PipCloseDialogComponent, { data: { pip: this.pip }, width: '560px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.changed.emit());
  }
}

/** A PIP in a dialog (team list). Closes with 'edit' to open the draft editor. */
@Component({
  selector: 'app-pip-detail-dialog',
  template: `
    <mat-dialog-content>
      <mat-progress-bar mode="indeterminate" *ngIf="!pip"></mat-progress-bar>
      <app-pip-view *ngIf="pip" [pip]="pip" (changed)="onChange($event)"></app-pip-view>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button></mat-dialog-actions>
  `,
})
export class PipDetailDialogComponent implements OnInit {
  pip: Pip | null = null;
  constructor(private http: HttpService, private ref: MatDialogRef<PipDetailDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: { id: number }) {}
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.http.GET(PerformanceController.pip, [{ key: 'id', value: this.data.id }]).subscribe((r) => (this.pip = r?.isSuccess ? r.data : null));
  }
  onChange(what: string | void): void {
    if (what === 'edit' || what === 'deleted') this.ref.close(what);
    else this.load();
  }
}

/** Create / edit a draft PIP. Closes with its id. */
@Component({
  selector: 'app-pip-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.pip ? 'perf.editPip' : 'perf.newPip') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-perf-person-picker *ngIf="!data.pip && !data.preset" (picked)="person = $event"></app-perf-person-picker>
      <div class="worker m-b-12" *ngIf="data.pip || data.preset">{{ data.pip?.employee?.name || data.preset?.person?.name }}</div>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.reason' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="v.reason" maxlength="2000" required></textarea>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.support' | translate }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="v.support" maxlength="2000"></textarea>
        <mat-hint>{{ 'perf.supportHint' | translate }}</mat-hint>
      </mat-form-field>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.startDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.startDate" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.duration' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.durationDays">
            <mat-option *ngFor="let d of durations" [value]="d">{{ 'perf.days' | translate: { n: d } }}</mat-option>
          </mat-select>
          <mat-hint>{{ 'perf.endsOn' | translate }} {{ endDate }}</mat-hint>
        </mat-form-field>
      </div>
      <div class="section-label">{{ 'perf.objectives' | translate }}</div>
      <table class="lines">
        <thead><tr><th>{{ 'perf.objective' | translate }}</th><th>{{ 'perf.successCriteria' | translate }}</th><th>{{ 'perf.due' | translate }}</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let o of objectives; let i = index">
            <td><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput [(ngModel)]="o.title" maxlength="250" /></mat-form-field></td>
            <td><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput [(ngModel)]="o.successCriteria" maxlength="1000" /></mat-form-field></td>
            <td style="width: 160px"><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput type="date" [(ngModel)]="o.dueDate" [min]="v.startDate" [max]="endDate" /></mat-form-field></td>
            <td class="act"><button mat-icon-button type="button" (click)="objectives.splice(i, 1)"><mat-icon>delete_outline</mat-icon></button></td>
          </tr>
        </tbody>
      </table>
      <button mat-stroked-button type="button" class="m-t-8" (click)="addObjective()"><mat-icon>add</mat-icon>{{ 'perf.addObjective' | translate }}</button>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'perf.saveDraft' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class PipDialogComponent {
  readonly durations = PIP_DURATIONS;
  person: PerfPerson | null = null;
  v: any;
  objectives: { id: number; title: string; successCriteria: string; dueDate: string }[];
  error = '';
  saving = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<PipDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { pip: Pip | null; preset?: { person: PerfPerson; source: PipSource; sourceId: number; reason: string } }
  ) {
    const p = data.pip;
    this.person = p?.employee ?? data.preset?.person ?? null;
    this.v = {
      reason: p?.reason ?? data.preset?.reason ?? '',
      support: p?.support ?? '',
      startDate: p ? ymd(p.startDate) : todayYmd(),
      durationDays: p?.durationDays ?? 60,
    };
    this.objectives = (p?.objectives ?? []).map((o) => ({ id: o.id, title: o.title, successCriteria: o.successCriteria ?? '', dueDate: ymd(o.dueDate) }));
    if (!this.objectives.length) this.addObjective();
  }

  get endDate(): string {
    return this.v.startDate ? addDaysYmd(this.v.startDate, +this.v.durationDays) : '';
  }

  addObjective(): void {
    this.objectives.push({ id: 0, title: '', successCriteria: '', dueDate: '' });
  }

  save(): void {
    this.error = '';
    const rows = this.objectives.filter((o) => o.title.trim());
    if (!this.person) this.error = 'records.pickEmployee';
    else if (!this.v.reason.trim()) this.error = 'perf.reasonRequired';
    else if (!this.v.startDate) this.error = 'perf.dateRequired';
    else if (!rows.length) this.error = 'perf.objectiveRequired';
    if (this.error) return;
    const body = {
      id: this.data.pip?.id ?? 0,
      userId: this.person!.id,
      source: this.data.pip?.source ?? this.data.preset?.source ?? 'Manual',
      sourceId: this.data.pip?.sourceId ?? this.data.preset?.sourceId ?? null,
      reason: this.v.reason.trim(),
      support: this.v.support.trim() || null,
      startDate: this.v.startDate,
      durationDays: +this.v.durationDays,
      objectives: rows.map((o) => ({ id: o.id, title: o.title.trim(), successCriteria: o.successCriteria.trim() || null, dueDate: o.dueDate || null, status: 'Open' })),
    };
    this.saving = true;
    this.http.POST(PerformanceController.savePip, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(r.data);
    });
  }
}

@Component({
  selector: 'app-pip-review-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'perf.addFollowUp' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.reviewDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="date" [max]="today" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.overall' | translate }}</mat-label>
          <mat-select [(ngModel)]="rating">
            <mat-option *ngFor="let r of ratings" [value]="r">{{ ('perf.status.' + r) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.notes' | translate }}</mat-label>
        <textarea matInput rows="4" [(ngModel)]="notes" maxlength="3000" required></textarea>
      </mat-form-field>
      <div class="section-label">{{ 'perf.objectives' | translate }}</div>
      <table class="lines">
        <tbody>
          <tr *ngFor="let o of objectives">
            <td>{{ o.title }}</td>
            <td style="width: 150px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="o.status">
                  <mat-option *ngFor="let s of objStatuses" [value]="s">{{ ('perf.status.' + s) | translate }}</mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td><mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100"><input matInput [(ngModel)]="o.comment" maxlength="1000" [placeholder]="'perf.comment' | translate" /></mat-form-field></td>
          </tr>
        </tbody>
      </table>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving || !notes.trim()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class PipReviewDialogComponent {
  readonly today = todayYmd();
  readonly ratings: PipReviewRating[] = ['OnTrack', 'AtRisk', 'OffTrack'];
  readonly objStatuses: PipObjectiveStatus[] = ['Open', 'Met', 'NotMet'];
  date = todayYmd();
  rating: PipReviewRating = 'OnTrack';
  notes = '';
  objectives: PipObjective[];
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<PipReviewDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: { pip: Pip }) {
    this.objectives = data.pip.objectives.map((o) => ({ ...o, comment: o.comment ?? '' }));
  }

  save(): void {
    this.saving = true;
    this.http.POST(PerformanceController.pipReview, { pipId: this.data.pip.id, reviewDate: this.date, rating: this.rating, notes: this.notes.trim(), objectives: this.objectives })
      .subscribe((r) => {
        this.saving = false;
        if (this.alert.fromResponse(r)) this.ref.close(true);
      });
  }
}

@Component({
  selector: 'app-pip-close-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'perf.closePip' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-radio-group [(ngModel)]="outcome" class="d-flex flex-column gap-8 m-b-12">
        <mat-radio-button *ngFor="let o of outcomes" [value]="o">{{ ('perf.outcomes.' + o) | translate }}</mat-radio-button>
      </mat-radio-group>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="outcome === 'Extended'" class="w-100">
        <mat-label>{{ 'perf.extendBy' | translate }}</mat-label>
        <mat-select [(ngModel)]="extendDays">
          <mat-option *ngFor="let d of durations" [value]="d">{{ 'perf.days' | translate: { n: d } }}</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.outcomeNote' | translate }}</mat-label>
        <textarea matInput rows="4" [(ngModel)]="note" maxlength="2000" required></textarea>
      </mat-form-field>
      <div class="note m-t-12" *ngIf="outcome === 'Failed'"><mat-icon>info</mat-icon>{{ 'perf.failedHint' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button [color]="outcome === 'Failed' || outcome === 'Cancelled' ? 'warn' : 'primary'" type="button" (click)="save()" [disabled]="saving || !note.trim()">
        {{ 'actions.save' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class PipCloseDialogComponent {
  readonly outcomes: PipStatus[] = ['Succeeded', 'Extended', 'Failed', 'Cancelled'];
  readonly durations = PIP_DURATIONS;
  outcome: PipStatus = 'Succeeded';
  extendDays = 30;
  note = '';
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<PipCloseDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: { pip: Pip }) {}

  async save(): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmClosePip', { outcome: this.alert.t('perf.outcomes.' + this.outcome) }))) return;
    this.saving = true;
    this.http.POST(PerformanceController.closePip, { pipId: this.data.pip.id, outcome: this.outcome, extendDays: this.outcome === 'Extended' ? this.extendDays : null, note: this.note.trim() })
      .subscribe((r) => {
        this.saving = false;
        if (this.alert.fromResponse(r)) this.ref.close(true);
      });
  }
}
