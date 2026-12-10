import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { EmployeeRelationsController as Api } from 'src/base/APIs/EmployeeRelationsController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfPerson, listOf, withDetails } from '../performance/performance.models';
import { PerfNoteDialogComponent } from '../performance/perf-shared.component';
import { LetterDialogComponent, downloadErFile } from './er-shared.component';
import { IssueLetterDialogComponent } from './hr-pages.component';
import { CASE_STATUSES, CaseStatus, ErCase, ErLetter, ErSession, ErSummary, PENALTY_TYPES, PenaltySuggestion, PenaltyType, Violation, needsValue } from './relations.models';

const HR_ROLES = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** /relations/cases — HR: every case with the dashboard; investigators: their cases; managers: their reports. */
@Component({
  selector: 'app-er-cases',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="tiles" *ngIf="sum">
          <div class="tile t-warning"><span class="v">{{ sum.reported }}</span><span class="l">{{ 'er.sum.reported' | translate }}</span></div>
          <div class="tile"><span class="v">{{ sum.underInvestigation }}</span><span class="l">{{ 'er.sum.underInvestigation' | translate }}</span></div>
          <div class="tile t-danger"><span class="v">{{ sum.oldCases }}</span><span class="l">{{ 'er.sum.oldCases' | translate }}</span></div>
          <div class="tile"><span class="v">{{ sum.activePenalties }}</span><span class="l">{{ 'er.sum.activePenalties' | translate }}</span></div>
          <div class="tile t-warning"><span class="v">{{ sum.openAppeals }}</span><span class="l">{{ 'er.sum.openAppeals' | translate }}</span></div>
          <div class="tile t-warning"><span class="v">{{ sum.openComplaints }}</span><span class="l">{{ 'er.sum.openComplaints' | translate }}</span></div>
          <div class="tile"><span class="v" dir="ltr">{{ sum.payrollPendingAmount | number: '1.0-2' }}</span><span class="l">{{ 'er.sum.payrollPending' | translate: { n: sum.payrollPending } }}</span></div>
          <div class="tile"><span class="v">{{ sum.lettersToSign }}</span><span class="l">{{ 'er.sum.lettersToSign' | translate }}</span></div>
        </div>
        <div class="note m-t-12" *ngIf="!isHr"><mat-icon>info</mat-icon>{{ 'er.casesHintMgr' | translate }}</div>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'er.searchCase' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" (keyup.enter)="load()" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'records.status' | translate }}</mat-label>
            <mat-select [(ngModel)]="status" (selectionChange)="load()">
              <mat-option value="">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ ('er.caseStatus.' + s) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="report()"><mat-icon>report</mat-icon>{{ 'er.reportViolation' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <table class="lines" *ngIf="cases.length; else none">
          <thead>
            <tr>
              <th>{{ 'er.case' | translate }}</th>
              <th>{{ 'records.employee' | translate }}</th>
              <th>{{ 'er.violation' | translate }}</th>
              <th>{{ 'er.incidentDate' | translate }}</th>
              <th>{{ 'er.reportedBy' | translate }}</th>
              <th>{{ 'records.status' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of cases" class="clickable" (click)="open(c)">
              <td class="nowrap"><a [routerLink]="['/relations/cases', c.id]" (click)="$event.stopPropagation()">{{ c.caseNumber }}</a></td>
              <td><b>{{ c.employee.name }}</b> <small class="muted-text">{{ c.employee.code }}</small></td>
              <td class="small">{{ c.violationName || ('er.unclassified' | translate) }}</td>
              <td class="nowrap">{{ c.incidentDate | date: 'yyyy-MM-dd' }}</td>
              <td class="small">{{ c.reportedByName }}<small class="muted-text d-block">{{ ('er.source.' + c.source) | translate }}</small></td>
              <td><app-er-status [s]="c.status"></app-er-status>
                <small class="muted-text d-block" *ngIf="c.outcome">{{ ('er.outcome.' + c.outcome) | translate }}</small></td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'er.noCases' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./relations.scss'],
})
export class CasesComponent implements OnInit {
  cases: ErCase[] = [];
  sum: ErSummary | null = null;
  statuses = CASE_STATUSES;
  status: CaseStatus | '' = '';
  search = '';
  loading = false;
  isHr = false;

  constructor(private http: HttpService, private dialog: MatDialog, private router: Router, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists(HR_ROLES);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    const p = [];
    if (this.status) p.push({ key: 'status', value: this.status });
    if (this.search.trim()) p.push({ key: 'search', value: this.search.trim() });
    this.http.GET(Api.cases, p).subscribe((res) => {
      this.loading = false;
      this.cases = listOf<ErCase>(res);
    });
    if (this.isHr) this.http.GET(Api.summary).subscribe((res) => res?.isSuccess && (this.sum = res.data));
  }

  open(c: ErCase): void {
    this.router.navigate(['/relations/cases', c.id]);
  }

  report(): void {
    this.dialog.open(ReportCaseDialogComponent, { width: '620px' }).afterClosed().subscribe((ok) => ok && this.load());
  }
}

/** Report a violation of a team member (HR: anyone). */
@Component({
  selector: 'app-er-report-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'er.reportViolation' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-perf-person-picker (picked)="person = $event"></app-perf-person-picker>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.incidentDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="m.incidentDate" [max]="today" dir="ltr" />
        </mat-form-field>
        <span></span>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.violationOptional' | translate }}</mat-label>
        <mat-select [(ngModel)]="m.violationId">
          <mat-option [value]="null">—</mat-option>
          <mat-option *ngFor="let v of violations" [value]="v.id">{{ v.code }} · {{ v.name }}</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.whatHappened' | translate }}</mat-label>
        <textarea matInput rows="5" [(ngModel)]="m.description" maxlength="3000" required></textarea>
      </mat-form-field>
      <div class="ess-note">{{ 'er.reportHint' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!person || !m.description.trim() || saving" (click)="save()">{{ 'er.sendReport' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class ReportCaseDialogComponent implements OnInit {
  person: PerfPerson | null = null;
  violations: Violation[] = [];
  today = ymd(new Date());
  m: any = { incidentDate: this.today, violationId: null, description: '' };
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ReportCaseDialogComponent>) {}

  ngOnInit(): void {
    this.http.GET(Api.violations).subscribe((r) => (this.violations = listOf<Violation>(r)));
  }

  save(): void {
    this.saving = true;
    this.http.POST(Api.report, { ...this.m, userId: this.person!.id }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'er.reported')) this.ref.close(true);
    });
  }
}

/** /relations/cases/:id — the case file: facts, investigation, sessions, statement, files, letters, decision. */
@Component({
  selector: 'app-er-case',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card" *ngIf="c">
      <mat-card-content>
        <div class="perf-head">
          <span class="who">{{ c.caseNumber }} · {{ c.employee.name }}</span>
          <app-er-status [s]="c.status"></app-er-status>
          <span class="spacer"></span>
          <button mat-button routerLink="/relations/cases"><mat-icon>arrow_forward</mat-icon>{{ 'er.allCases' | translate }}</button>
        </div>
        <div class="facts">
          <div><span class="k">{{ 'records.employee' | translate }}</span>{{ c.employee.name }} · {{ c.employee.code }}<br /><small class="muted-text">{{ c.employee.jobName }}</small></div>
          <div><span class="k">{{ 'er.violation' | translate }}</span>{{ c.violationName || ('er.unclassified' | translate) }}</div>
          <div><span class="k">{{ 'er.incidentDate' | translate }}</span>{{ c.incidentDate | date: 'yyyy-MM-dd' }}
            <small class="muted-text d-block">{{ 'er.daysAgo' | translate: { n: c.daysSinceIncident } }}</small></div>
          <div><span class="k">{{ 'er.reportedBy' | translate }}</span>{{ c.reportedByName }} · {{ ('er.source.' + c.source) | translate }}<br />
            <small class="muted-text">{{ c.reportedAt | date: 'yyyy-MM-dd' }}</small></div>
          <div *ngIf="c.investigatorName"><span class="k">{{ 'er.investigator' | translate }}</span>{{ c.investigatorName }}</div>
        </div>
        <div class="callout warn" *ngIf="c.canManage && (c.status === 'Reported' || c.status === 'UnderInvestigation') && c.daysSinceIncident > 30">{{ 'er.lateWarning' | translate }}</div>
        <div class="section-label">{{ 'er.description' | translate }}</div>
        <div class="pre m-b-12">{{ c.description }}</div>

        <ng-container *ngIf="!c.canManage">
          <div class="callout">{{ 'er.reporterView' | translate }}</div>
        </ng-container>

        <ng-container *ngIf="c.canManage">
          <div class="c-actions m-b-12">
            <button mat-flat-button color="primary" *ngIf="c.canDecide && c.status === 'Reported'" (click)="investigate()"><mat-icon>search</mat-icon>{{ 'er.startInvestigation' | translate }}</button>
            <button mat-stroked-button *ngIf="c.canDecide && c.status === 'UnderInvestigation'" (click)="investigate()">{{ 'er.changeInvestigator' | translate }}</button>
            <button mat-flat-button color="primary" *ngIf="c.canDecide && c.status === 'UnderInvestigation'" (click)="decide()"><mat-icon>gavel</mat-icon>{{ 'er.decide' | translate }}</button>
            <button mat-button color="warn" *ngIf="c.canDecide && (c.status === 'Reported' || c.status === 'UnderInvestigation')" (click)="dismiss()">{{ 'er.dismiss' | translate }}</button>
          </div>

          <div class="callout ok" *ngIf="c.status === 'Decided' || c.status === 'Dismissed'">
            <b>{{ (c.outcome ? 'er.outcome.' + c.outcome : 'er.caseStatus.Dismissed') | translate }} · {{ c.decidedAt | date: 'yyyy-MM-dd' }}</b>{{ c.decisionNote }}
          </div>
          <div class="card m-b-12" *ngIf="c.penalty as p">
            <div class="c-top"><span class="c-title">{{ p.penaltyNumber }} · <app-er-penalty [type]="p.penaltyType" [value]="p.value"></app-er-penalty></span>
              <app-er-status [s]="p.status" prefix="er.penaltyStatus"></app-er-status></div>
            <div class="c-meta">{{ 'er.occurrence' | translate: { n: p.occurrence } }} · {{ 'er.effective' | translate }} {{ p.effectiveDate | date: 'yyyy-MM-dd' }}
              · {{ 'er.expiresOn' | translate }} {{ p.expiresOn | date: 'yyyy-MM-dd' }}</div>
            <div class="c-meta" *ngIf="p.deductionAmount">{{ 'er.deduction' | translate }}: <b dir="ltr">{{ p.deductionAmount | number: '1.2-2' }}</b>
              · {{ ('er.payroll.' + p.payrollStatus) | translate }}</div>
            <div class="c-meta" *ngIf="p.appeal">{{ 'er.appealLabel' | translate }}: <app-er-status [s]="p.appeal.status" prefix="er.appealStatus"></app-er-status></div>
          </div>

          <div class="section">
            <div class="section-head"><span class="t">{{ 'er.sessions' | translate }}</span><span class="spacer"></span>
              <button mat-stroked-button *ngIf="c.status === 'UnderInvestigation'" (click)="session(null)"><mat-icon>event</mat-icon>{{ 'er.addSession' | translate }}</button></div>
            <div class="session" *ngFor="let s of c.sessions">
              <div class="section-head"><b>{{ s.sessionAt | date: 'yyyy-MM-dd HH:mm' }}</b><span class="muted-text small">{{ s.location }}</span>
                <span class="pst" [ngClass]="s.employeeAttended ? 'ok' : 'warn'">{{ (s.employeeAttended ? 'er.attended' : 'er.notAttended') | translate }}</span>
                <span class="spacer"></span>
                <ng-container *ngIf="c.status === 'UnderInvestigation'">
                  <button mat-icon-button (click)="session(s)"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button color="warn" (click)="deleteSession(s)"><mat-icon>delete_outline</mat-icon></button>
                </ng-container>
              </div>
              <div class="small muted-text" *ngIf="s.attendees">{{ 'er.attendees' | translate }}: {{ s.attendees }}</div>
              <div class="pre small" *ngIf="s.minutes">{{ s.minutes }}</div>
            </div>
            <div class="muted-text small" *ngIf="!c.sessions.length">{{ 'er.noSessions' | translate }}</div>
          </div>

          <div class="section">
            <div class="section-head"><span class="t">{{ 'er.statement' | translate }}</span>
              <span class="muted-text small" *ngIf="c.statementAt">{{ c.statementAt | date: 'yyyy-MM-dd HH:mm' }}</span></div>
            <div class="pre" *ngIf="c.employeeStatement; else noStatement">{{ c.employeeStatement }}</div>
            <ng-template #noStatement><div class="muted-text small">{{ 'er.noStatement' | translate }}</div></ng-template>
          </div>

          <div class="section">
            <div class="section-head"><span class="t">{{ 'er.files' | translate }}</span><span class="spacer"></span>
              <input type="file" #f hidden accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" (change)="upload(f)" />
              <button mat-stroked-button (click)="f.click()" [disabled]="uploading"><mat-icon>attach_file</mat-icon>{{ 'er.attach' | translate }}</button></div>
            <div class="chip-list">
              <button mat-stroked-button *ngFor="let x of c.files" (click)="download(x.id, x.fileName)"><mat-icon>download</mat-icon>{{ x.fileName }}</button>
            </div>
            <div class="muted-text small" *ngIf="!c.files.length">{{ 'er.noFiles' | translate }}</div>
          </div>

          <div class="section">
            <div class="section-head"><span class="t">{{ 'er.letters' | translate }}</span><span class="spacer"></span>
              <button mat-stroked-button *ngIf="c.canDecide" (click)="issue()"><mat-icon>mail</mat-icon>{{ 'er.issueLetter' | translate }}</button></div>
            <table class="lines" *ngIf="c.letters.length; else noLetters">
              <tbody>
                <tr *ngFor="let l of c.letters">
                  <td class="nowrap"><a href="javascript:void(0)" (click)="viewLetter(l)">{{ l.letterNumber }}</a></td>
                  <td>{{ l.subject }}</td>
                  <td class="nowrap">{{ l.issuedAt | date: 'yyyy-MM-dd' }}</td>
                  <td><span class="pst" [ngClass]="l.signedAt ? 'ok' : l.refusedAt ? 'bad' : l.requiresSignature ? 'warn' : ''">{{ letterState(l) | translate }}</span></td>
                </tr>
              </tbody>
            </table>
            <ng-template #noLetters><div class="muted-text small">{{ 'er.noLetters' | translate }}</div></ng-template>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
  `,
  styleUrls: ['./relations.scss'],
})
export class CaseDetailComponent implements OnInit {
  c: ErCase | null = null;
  loading = false;
  uploading = false;
  private id = 0;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.id = +(this.route.snapshot.paramMap.get('id') ?? 0);
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(Api.case, [{ key: 'id', value: this.id }]).subscribe((res) => {
      this.loading = false;
      if (res?.isSuccess) this.c = res.data;
      else {
        this.alert.fromResponse(res);
        this.router.navigate(['/relations/cases']);
      }
    });
  }

  letterState(l: ErLetter): string {
    return l.signedAt ? 'er.letterState.signed' : l.refusedAt ? 'er.letterState.refused' : l.requiresSignature ? 'er.letterState.toSign' : 'er.letterState.issued';
  }

  investigate(): void {
    this.dialog.open(InvestigationDialogComponent, { width: '560px', data: this.c }).afterClosed().subscribe((ok) => ok && this.load());
  }

  session(s: ErSession | null): void {
    this.dialog.open(SessionDialogComponent, { width: '640px', data: { caseId: this.c!.id, session: s } }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async deleteSession(s: ErSession): Promise<void> {
    if (!(await this.alert.confirm('er.confirmDeleteSession', {}, 'actions.delete', true))) return;
    this.http.POST(Api.deleteSession, s.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }

  decide(): void {
    this.dialog.open(DecideDialogComponent, { width: '720px', data: this.c }).afterClosed().subscribe((ok) => ok && this.load());
  }

  dismiss(): void {
    this.dialog
      .open(PerfNoteDialogComponent, { width: '520px', data: { title: 'er.dismiss', label: 'er.dismissReason', required: true, confirm: 'er.dismiss', danger: true } })
      .afterClosed()
      .subscribe((reason) => {
        if (!reason) return;
        this.http.POST(Api.dismiss, { caseId: this.c!.id, reason }).subscribe((res) => this.alert.fromResponse(res) && this.load());
      });
  }

  upload(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('id', String(this.c!.id));
    fd.append('file', file, file.name);
    this.uploading = true;
    this.http.POST(Api.uploadCaseFile, fd, [], true).subscribe((res) => {
      this.uploading = false;
      if (this.alert.fromResponse(res)) this.load();
    });
  }

  download(id: number, name: string): void {
    downloadErFile(this.http, this.alert, id, name);
  }

  issue(): void {
    this.dialog
      .open(IssueLetterDialogComponent, { width: '760px', data: { person: this.c!.employee, caseId: this.c!.id } })
      .afterClosed()
      .subscribe((ok) => ok && this.load());
  }

  viewLetter(l: ErLetter): void {
    this.dialog.open(LetterDialogComponent, { width: '720px', data: { letter: l, mine: false } });
  }
}

/** HR: open the investigation (investigator, violation). */
@Component({
  selector: 'app-er-investigation-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'er.startInvestigation' | translate }} — {{ data.caseNumber }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="muted-text small m-b-12" *ngIf="data.investigatorName">{{ 'er.investigator' | translate }}: <b>{{ data.investigatorName }}</b></div>
      <app-perf-person-picker label="er.investigatorOptional" (picked)="investigator = $event"></app-perf-person-picker>
      <div class="ess-note m-b-12">{{ 'er.investigatorHint' | translate }}</div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.violation' | translate }}</mat-label>
        <mat-select [(ngModel)]="violationId">
          <mat-option [value]="null">—</mat-option>
          <mat-option *ngFor="let v of violations" [value]="v.id">{{ v.code }} · {{ v.name }}</mat-option>
        </mat-select>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class InvestigationDialogComponent implements OnInit {
  investigator: PerfPerson | null = null;
  violationId: number | null;
  violations: Violation[] = [];
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<InvestigationDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: ErCase) {
    this.violationId = data.violationId ?? null;
  }

  ngOnInit(): void {
    this.http.GET(Api.violations).subscribe((r) => (this.violations = listOf<Violation>(r)));
  }

  save(): void {
    this.saving = true;
    this.http.POST(Api.startInvestigation, { caseId: this.data.id, investigatorId: this.investigator?.id ?? this.data.investigatorId ?? null, violationId: this.violationId })
      .subscribe((res) => {
        this.saving = false;
        if (this.alert.fromResponse(res)) this.ref.close(true);
      });
  }
}

/** An investigation session and its minutes; a new one can send the summons letter. */
@Component({
  selector: 'app-er-session-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.session ? 'er.editSession' : 'er.addSession') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.sessionAt' | translate }}</mat-label>
          <input matInput type="datetime-local" [(ngModel)]="m.sessionAt" dir="ltr" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'er.location' | translate }}</mat-label>
          <input matInput [(ngModel)]="m.location" maxlength="200" />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.attendees' | translate }}</mat-label>
        <input matInput [(ngModel)]="m.attendees" maxlength="500" />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.minutes' | translate }}</mat-label>
        <textarea matInput rows="8" [(ngModel)]="m.minutes" maxlength="8000"></textarea>
      </mat-form-field>
      <mat-checkbox [(ngModel)]="m.employeeAttended" class="d-block">{{ 'er.attended' | translate }}</mat-checkbox>
      <mat-checkbox *ngIf="!data.session" [(ngModel)]="m.issueSummons" class="d-block">{{ 'er.sendSummons' | translate }}</mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.sessionAt || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class SessionDialogComponent {
  m: any;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<SessionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { caseId: number; session: ErSession | null }) {
    const s = data.session;
    this.m = s
      ? { id: s.id, caseId: data.caseId, sessionAt: s.sessionAt.substring(0, 16), location: s.location, attendees: s.attendees, minutes: s.minutes, employeeAttended: s.employeeAttended }
      : { id: 0, caseId: data.caseId, sessionAt: '', location: '', attendees: '', minutes: '', employeeAttended: false, issueSummons: true };
  }

  save(): void {
    this.saving = true;
    this.http.POST(Api.saveSession, this.m).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

/** HR decision: no violation, or the penalty of the list for this occurrence (editable), with the monthly cap. */
@Component({
  selector: 'app-er-decide-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'er.decide' | translate }} — {{ data.caseNumber }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-radio-group [(ngModel)]="m.outcome" class="d-block m-b-12">
        <mat-radio-button value="Penalty">{{ 'er.outcome.Penalty' | translate }}</mat-radio-button>
        <mat-radio-button value="NoViolation" class="m-l-12">{{ 'er.outcome.NoViolation' | translate }}</mat-radio-button>
      </mat-radio-group>
      <ng-container *ngIf="m.outcome === 'Penalty'">
        <div class="grid-2">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'er.violation' | translate }}</mat-label>
            <mat-select [(ngModel)]="m.violationId" (selectionChange)="suggest()" required>
              <mat-option *ngFor="let v of violations" [value]="v.id">{{ v.code }} · {{ v.name }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'er.effective' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="m.effectiveDate" (change)="suggest()" dir="ltr" />
          </mat-form-field>
        </div>
        <div class="callout" *ngIf="s">
          <b>{{ 'er.occurrence' | translate: { n: s.occurrence } }}<ng-container *ngIf="s.penaltyType"> · {{ 'er.listSays' | translate }}:
            <app-er-penalty [type]="s.penaltyType" [value]="s.value"></app-er-penalty></ng-container></b>
          {{ 'er.dailyWage' | translate }}: <span dir="ltr">{{ s.dailyWage | number: '1.2-2' }}</span> ·
          {{ 'er.monthDeductions' | translate: { d: s.monthDeductionDays, max: s.maxMonthlyDeductionDays } }}
          <ng-container *ngIf="s.previous.length"><br />{{ 'er.previous' | translate }}:
            <ng-container *ngFor="let p of s.previous; let last = last">{{ p.penaltyNumber }} ({{ p.effectiveDate | date: 'yyyy-MM-dd' }}){{ last ? '' : '، ' }}</ng-container></ng-container>
        </div>
        <div class="grid-2">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'er.penalty' | translate }}</mat-label>
            <mat-select [(ngModel)]="m.penaltyType" required>
              <mat-option *ngFor="let t of types" [value]="t">{{ ('er.penaltyType.' + t) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="needs(m.penaltyType)">
            <mat-label>{{ (m.penaltyType === 'WagePercent' ? 'er.percent' : 'er.days') | translate }}</mat-label>
            <input matInput type="number" min="0" [max]="m.penaltyType === 'WagePercent' ? 100 : 5" step="0.5" [(ngModel)]="m.value" dir="ltr" />
          </mat-form-field>
        </div>
        <div class="m-b-12" *ngIf="s && amount() > 0">{{ 'er.deduction' | translate }}: <b dir="ltr">{{ amount() | number: '1.2-2' }}</b></div>
        <div class="callout warn" *ngIf="m.penaltyType === 'DismissalWithAward' || m.penaltyType === 'DismissalWithoutAward'">{{ 'er.dismissalHint' | translate }}</div>
        <div class="callout warn" *ngIf="data.daysSinceIncident > 30">{{ 'er.lateWarning' | translate }}</div>
        <mat-checkbox [(ngModel)]="m.issueLetter" class="d-block m-b-12">{{ 'er.issuePenaltyLetter' | translate }}</mat-checkbox>
      </ng-container>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.decisionNote' | translate }}</mat-label>
        <textarea matInput rows="4" [(ngModel)]="m.note" maxlength="3000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!valid() || saving" (click)="save()"><mat-icon>gavel</mat-icon>{{ 'er.issueDecision' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class DecideDialogComponent implements OnInit {
  m: any;
  s: PenaltySuggestion | null = null;
  violations: Violation[] = [];
  types = PENALTY_TYPES;
  needs = needsValue;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<DecideDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: ErCase) {
    this.m = { caseId: data.id, outcome: 'Penalty', violationId: data.violationId ?? null, penaltyType: null, value: null, effectiveDate: ymd(new Date()), note: '', issueLetter: true };
  }

  ngOnInit(): void {
    this.http.GET(Api.violations).subscribe((r) => (this.violations = listOf<Violation>(r)));
    this.suggest();
  }

  suggest(): void {
    const p: any[] = [{ key: 'caseId', value: this.data.id }, { key: 'date', value: this.m.effectiveDate }];
    if (this.m.violationId) p.push({ key: 'violationId', value: this.m.violationId });
    this.http.GET(Api.suggest, p).subscribe((res) => {
      if (!res?.isSuccess) return;
      this.s = res.data;
      if (this.s?.penaltyType) {
        this.m.penaltyType = this.s.penaltyType;
        this.m.value = this.s.value;
      }
    });
  }

  amount(): number {
    if (!this.s) return 0;
    const v = +this.m.value || 0;
    const t = this.m.penaltyType as PenaltyType;
    const days = t === 'WagePercent' ? v / 100 : t === 'WageDays' || t === 'Suspension' ? v : 0;
    return Math.round(days * this.s.dailyWage * 100) / 100;
  }

  valid(): boolean {
    if (this.m.outcome !== 'Penalty') return true;
    return !!this.m.violationId && !!this.m.penaltyType && (!needsValue(this.m.penaltyType) || +this.m.value > 0);
  }

  save(): void {
    this.saving = true;
    const body = { ...this.m, value: needsValue(this.m.penaltyType) ? +this.m.value : 0 };
    this.http.POST(Api.decide, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'er.decided')) this.ref.close(true);
    });
  }
}
