import { Component, EventEmitter, Inject, Input, OnInit, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ExitController } from 'src/base/APIs/EmployeeRecordsController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { EXIT_REASONS, ExitInterview, HandoverTask, Leaver, Person, day, list, withDetails } from './records.utils';

/** Add / edit a handover task of a leaving employee. */
@Component({
  selector: 'app-handover-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.task ? 'records.exit.editTask' : 'records.exit.addTask') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'records.exit.taskTitle' | translate }}</mat-label>
        <input matInput [(ngModel)]="v.title" maxlength="200" required />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'records.exit.taskDescription' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="v.description" maxlength="1000"></textarea>
      </mat-form-field>
      <div class="grid-2 m-t-12">
        <app-employee-picker label="records.exit.receiver" [required]="false" [name]="data.task?.receiverName" (picked)="receiver = $event; receiverTouched = true"></app-employee-picker>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.exit.dueDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.dueDate" />
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class HandoverDialogComponent {
  receiver: Person | null = null;
  receiverTouched = false;
  saving = false;
  v = { title: this.data.task?.title ?? '', description: this.data.task?.description ?? '', dueDate: day(this.data.task?.dueDate) || this.data.lastDay };

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<HandoverDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { userId: number; lastDay: string; task: HandoverTask | null }
  ) {}

  save(): void {
    if (!this.v.title.trim()) { this.alert.error('records.exit.titleRequired'); return; }
    const receiverId = this.receiverTouched ? this.receiver?.id ?? null : this.data.task?.receiverId ?? null;
    const body = { id: this.data.task?.id ?? null, userId: this.data.userId, title: this.v.title.trim(), description: this.v.description.trim() || null, receiverId, dueDate: this.v.dueDate || null };
    this.saving = true;
    this.http.POST(ExitController.saveHandover, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}

/** Handover tasks list (one leaver, or "mine"): mark done / reopen, edit, cancel. */
@Component({
  selector: 'app-handover-list',
  template: `
    <div class="ho" *ngFor="let t of tasks" [ngClass]="'h-' + t.status" [class.late]="t.isOverdue">
      <div class="ho-main">
        <mat-checkbox color="primary" [checked]="t.status === 'Done'" [disabled]="!t.canUpdate || t.status === 'Cancelled'" (change)="toggle(t)"></mat-checkbox>
        <div class="ho-text">
          <div class="worker">{{ t.title }}</div>
          <div class="muted-text small" *ngIf="t.description">{{ t.description }}</div>
          <div class="small">
            <span *ngIf="showLeaver">{{ t.leaverName }} → </span>
            <span>{{ t.receiverName || ('records.exit.noReceiver' | translate) }}</span>
            <span *ngIf="t.dueDate" [class.danger-text]="t.isOverdue"> · {{ 'records.exit.due' | translate }} <span dir="ltr">{{ t.dueDate | date: 'dd/MM/yyyy' }}</span></span>
            <span class="muted-text" *ngIf="t.doneAt"> · {{ t.doneByName }} <span dir="ltr">{{ t.doneAt + 'Z' | date: 'dd/MM' }}</span></span>
          </div>
        </div>
        <span class="st" *ngIf="t.status === 'Cancelled'">{{ 'records.exit.cancelled' | translate }}</span>
        <button mat-icon-button type="button" *ngIf="t.canEdit" (click)="edit.emit(t)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
        <button mat-icon-button type="button" *ngIf="t.canEdit" (click)="cancel(t)" [matTooltip]="'records.exit.cancelTask' | translate"><mat-icon>block</mat-icon></button>
      </div>
    </div>
    <div class="empty small" *ngIf="!tasks.length">{{ 'records.exit.noTasks' | translate }}</div>
  `,
  styleUrls: ['./records.scss'],
})
export class HandoverListComponent {
  @Input() tasks: HandoverTask[] = [];
  @Input() showLeaver = false;
  @Output() edit = new EventEmitter<HandoverTask>();

  constructor(private http: HttpService, private alert: AlertService) {}

  toggle(t: HandoverTask): void {
    const status = t.status === 'Done' ? 'Open' : 'Done';
    this.http.POST(ExitController.setHandoverStatus, { id: t.id, status }).subscribe((r) => {
      if (this.alert.fromResponse(r)) t.status = status;
    });
  }

  async cancel(t: HandoverTask): Promise<void> {
    if (!(await this.alert.confirm('records.exit.confirmCancelTask', { name: t.title }))) return;
    this.http.POST(ExitController.setHandoverStatus, { id: t.id, status: 'Cancelled' }).subscribe((r) => {
      if (this.alert.fromResponse(r)) { t.status = 'Cancelled'; t.canEdit = false; }
    });
  }
}

/** A submitted exit interview (read only). */
@Component({
  selector: 'app-exit-interview-view',
  template: `
    <h2 mat-dialog-title>{{ e.workerName }} <small class="muted-text">{{ e.workerCode }}</small></h2>
    <mat-dialog-content class="rec-form">
      <div class="facts">
        <div><span class="muted-text">{{ 'records.exit.lastDay' | translate }}</span><strong dir="ltr">{{ e.lastWorkingDate | date: 'dd/MM/yyyy' }}</strong></div>
        <div><span class="muted-text">{{ 'records.exit.mainReason' | translate }}</span><strong>{{ e.mainReason ? (('records.exit.reason.' + e.mainReason) | translate) : '—' }}</strong></div>
        <div><span class="muted-text">{{ 'records.exit.wouldRecommend' | translate }}</span><strong>{{ yn(e.wouldRecommend) | translate }}</strong></div>
        <div><span class="muted-text">{{ 'records.exit.wouldReturn' | translate }}</span><strong>{{ yn(e.wouldReturn) | translate }}</strong></div>
      </div>
      <div class="bar-row" *ngFor="let r of rates">
        <span class="bar-label">{{ ('records.exit.rate.' + r.key) | translate }}</span>
        <span class="bar"><span class="fill" [style.width.%]="(r.value || 0) * 20"></span></span>
        <span class="bar-val" dir="ltr">{{ r.value || '—' }}/5</span>
      </div>
      <div class="comment m-t-12" *ngIf="e.comments">{{ e.comments }}</div>
      <div class="muted-text small m-t-12" *ngIf="e.submittedAt">{{ e.submittedByName }} · <span dir="ltr">{{ e.submittedAt + 'Z' | date: 'dd/MM/yyyy' }}</span></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button type="button" mat-dialog-close>{{ 'actions.close' | translate }}</button></mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ExitInterviewViewComponent {
  rates = [
    { key: 'management', value: this.e.rateManagement },
    { key: 'environment', value: this.e.rateEnvironment },
    { key: 'compensation', value: this.e.rateCompensation },
    { key: 'growth', value: this.e.rateGrowth },
  ];

  constructor(@Inject(MAT_DIALOG_DATA) public e: ExitInterview) {}

  yn(v?: boolean): string {
    return v === true ? 'records.exit.yes' : v === false ? 'records.exit.no' : '—';
  }
}

/** /employee-records/leavers — leaving employees: last day, handover, exit interview, clearance; and exit interview results (HR). */
@Component({
  selector: 'app-leavers',
  templateUrl: './leavers.component.html',
  styleUrls: ['./records.scss'],
})
export class LeaversComponent implements OnInit {
  leavers: Leaver[] = [];
  interviews: ExitInterview[] = [];
  open: Leaver | null = null;
  tasks: HandoverTask[] = [];
  includePast = false;
  loading = false;
  tab = 0;
  readonly isHr: boolean;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(ExitController.leavers, [{ key: 'includePast', value: this.includePast }]).subscribe((r) => {
      this.loading = false;
      this.leavers = list<Leaver>(r);
      if (this.open) this.select(this.leavers.find((l) => l.userId === this.open!.userId) ?? null);
    });
    if (this.isHr) this.http.GET(ExitController.interviews).subscribe((r) => (this.interviews = list<ExitInterview>(r)));
  }

  select(l: Leaver | null): void {
    this.open = l;
    this.tasks = [];
    if (!l) return;
    this.http.GET(ExitController.handover, [{ key: 'userId', value: l.userId }]).subscribe((r) => (this.tasks = list<HandoverTask>(r)));
  }

  addTask(task: HandoverTask | null = null): void {
    if (!this.open) return;
    this.dialog.open(HandoverDialogComponent, { data: { userId: this.open.userId, lastDay: day(this.open.lastWorkingDate), task }, width: '620px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  view(e: ExitInterview): void {
    this.dialog.open(ExitInterviewViewComponent, { data: e, width: '620px', maxWidth: '95vw' });
  }

  async skip(e: ExitInterview): Promise<void> {
    if (!(await this.alert.confirm('records.exit.confirmSkip', { name: e.workerName }))) return;
    this.http.POST(ExitController.skipInterview, e.id).subscribe((r) => this.alert.fromResponse(r) && this.load());
  }

  /** reasons of the completed interviews, most frequent first */
  get reasons(): { key: string; count: number; pct: number }[] {
    const done = this.interviews.filter((i) => i.status === 'Completed' && i.mainReason);
    const counts = EXIT_REASONS.map((k) => ({ key: k, count: done.filter((d) => d.mainReason === k).length }));
    return counts.filter((c) => c.count).sort((a, b) => b.count - a.count).map((c) => ({ ...c, pct: Math.round((100 * c.count) / Math.max(1, done.length)) }));
  }

  avg(key: keyof ExitInterview): string {
    const vals = this.interviews.filter((i) => i.status === 'Completed').map((i) => i[key] as number).filter((v) => !!v);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';
  }
}

/** /employee-records/exit — the employee's own exit interview and handover tasks (giving or receiving). */
@Component({
  selector: 'app-my-exit',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card" *ngIf="interview">
      <mat-card-content class="rec-form">
        <h4 class="section"><mat-icon>forum</mat-icon>{{ 'records.exit.myInterview' | translate }}</h4>
        <div class="ess-note m-b-12">{{ 'records.exit.interviewIntro' | translate: { date: (interview.lastWorkingDate | date: 'dd/MM/yyyy') } }}</div>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-wide">
          <mat-label>{{ 'records.exit.mainReason' | translate }}</mat-label>
          <mat-select [(ngModel)]="form.mainReason" required>
            <mat-option *ngFor="let r of reasons" [value]="r">{{ ('records.exit.reason.' + r) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <div class="criteria m-t-12">
          <div class="crit" *ngFor="let k of rateKeys">
            <div class="worker">{{ ('records.exit.rate.' + k.label) | translate }}</div>
            <div class="score-row">
              <button type="button" *ngFor="let n of [1, 2, 3, 4, 5]" class="score" [class.on]="form[k.key] === n" (click)="form[k.key] = n">{{ n }}</button>
              <span class="muted-text small">{{ form[k.key] ? (('records.probation.scale.' + form[k.key]) | translate) : '' }}</span>
            </div>
          </div>
        </div>
        <div class="yn">
          <span>{{ 'records.exit.wouldRecommend' | translate }}</span>
          <mat-button-toggle-group [(ngModel)]="form.wouldRecommend">
            <mat-button-toggle [value]="true">{{ 'records.exit.yes' | translate }}</mat-button-toggle>
            <mat-button-toggle [value]="false">{{ 'records.exit.no' | translate }}</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <div class="yn">
          <span>{{ 'records.exit.wouldReturn' | translate }}</span>
          <mat-button-toggle-group [(ngModel)]="form.wouldReturn">
            <mat-button-toggle [value]="true">{{ 'records.exit.yes' | translate }}</mat-button-toggle>
            <mat-button-toggle [value]="false">{{ 'records.exit.no' | translate }}</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
          <mat-label>{{ 'records.exit.comments' | translate }}</mat-label>
          <textarea matInput rows="4" [(ngModel)]="form.comments" maxlength="2000"></textarea>
        </mat-form-field>
        <div class="m-t-12">
          <button mat-flat-button color="primary" type="button" (click)="submit()" [disabled]="saving">{{ 'records.exit.submit' | translate }}</button>
        </div>
      </mat-card-content>
    </mat-card>

    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <h4 class="section"><mat-icon>swap_horiz</mat-icon>{{ 'records.exit.myHandover' | translate }}</h4>
        <app-handover-list [tasks]="tasks" [showLeaver]="true"></app-handover-list>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./records.scss'],
})
export class MyExitComponent implements OnInit {
  interview: ExitInterview | null = null;
  tasks: HandoverTask[] = [];
  form: any = {};
  saving = false;
  reasons = EXIT_REASONS;
  rateKeys = [
    { key: 'rateManagement', label: 'management' },
    { key: 'rateEnvironment', label: 'environment' },
    { key: 'rateCompensation', label: 'compensation' },
    { key: 'rateGrowth', label: 'growth' },
  ];

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.http.GET(ExitController.myInterview).subscribe((r) => (this.interview = r.isSuccess ? r.data : null));
    this.http.GET(ExitController.myHandover).subscribe((r) => (this.tasks = list<HandoverTask>(r)));
  }

  submit(): void {
    if (!this.form.mainReason || this.rateKeys.some((k) => !this.form[k.key])) {
      this.alert.error('records.exit.fillAll');
      return;
    }
    this.saving = true;
    this.http.POST(ExitController.submitInterview, { id: this.interview!.id, ...this.form }).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r), 'records.exit.thanks')) this.interview = null;
    });
  }
}
