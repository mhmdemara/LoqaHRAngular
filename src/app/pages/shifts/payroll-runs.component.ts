import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AttendancePayrollController } from 'src/base/APIs/AttendancePayrollController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { GenerateResult, PayrollLine, PayrollRun, PayrollRunDetails } from './attendance-payroll.models';
import { PayrollLineDialogComponent } from './payroll-line-dialog.component';

/**
 * /shifts/attendance-payroll — the monthly attendance deductions / additions (HR):
 * generate from the approved timesheets → review / adjust lines → approve → send to D365 (one document per pay code).
 */
@Component({
  selector: 'app-payroll-runs',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

        <!-- ================================================= list -->
        <ng-container *ngIf="!run">
          <div class="tab-head">
            <span class="muted-text">{{ 'attPay.run.intro' | translate }}</span>
          </div>
          <div class="filters">
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
              <mat-label>{{ 'attPay.run.year' | translate }}</mat-label>
              <mat-select [(ngModel)]="year" (selectionChange)="load()">
                <mat-option *ngFor="let y of years" [value]="y">{{ y }}</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
              <mat-label>{{ 'attPay.run.month' | translate }}</mat-label>
              <mat-select [(ngModel)]="genMonth">
                <mat-option *ngFor="let m of months" [value]="m">{{ m }}</mat-option>
              </mat-select>
            </mat-form-field>
            <button mat-flat-button color="primary" type="button" (click)="generate()" [disabled]="busy">
              <mat-icon>auto_mode</mat-icon>{{ 'attPay.run.generate' | translate }}
            </button>
          </div>

          <div class="table-responsive">
            <table mat-table [dataSource]="runs" class="w-100" [hidden]="!runs.length">
              <ng-container matColumnDef="month">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.run.month' | translate }}</th>
                <td mat-cell *matCellDef="let r"><div class="worker" dir="ltr">{{ r.year }}-{{ pad(r.month) }}</div><small class="muted-text" dir="ltr">{{ r.runNumber }}</small></td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>{{ 'shifts.status' | translate }}</th>
                <td mat-cell *matCellDef="let r"><span class="ess-chip" [ngClass]="statusClass(r.status)">{{ 'attPay.status.' + r.status | translate }}</span></td>
              </ng-container>
              <ng-container matColumnDef="employees">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.run.employees' | translate }}</th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.employees }}</td>
              </ng-container>
              <ng-container matColumnDef="deductions">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.run.deductions' | translate }}</th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.totalDeductions | number: '1.2-2' }}</td>
              </ng-container>
              <ng-container matColumnDef="earnings">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.run.earnings' | translate }}</th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.totalEarnings | number: '1.2-2' }}</td>
              </ng-container>
              <ng-container matColumnDef="erp">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.run.erp' | translate }}</th>
                <td mat-cell *matCellDef="let r" class="num">
                  {{ r.sentLines }}/{{ r.linesCount }}
                  <span class="ess-chip danger" *ngIf="r.failedLines">{{ 'attPay.run.failedN' | translate: { n: r.failedLines } }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let r" class="nowrap">
                  <button mat-icon-button type="button" (click)="open(r.id)" [matTooltip]="'actions.view' | translate"><mat-icon>visibility</mat-icon></button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="runCols"></tr>
              <tr mat-row *matRowDef="let r; columns: runCols" class="clickable" (click)="open(r.id)"></tr>
            </table>
          </div>
          <div class="empty" *ngIf="!loading && !runs.length">{{ 'attPay.run.empty' | translate }}</div>
        </ng-container>

        <!-- ================================================= one month -->
        <ng-container *ngIf="run">
          <div class="tab-head">
            <div>
              <button mat-icon-button type="button" (click)="back()" [matTooltip]="'actions.back' | translate"><mat-icon>arrow_back</mat-icon></button>
              <strong dir="ltr">{{ run.runNumber }}</strong>
              <span class="ess-chip m-l-8" [ngClass]="statusClass(run.status)">{{ 'attPay.status.' + run.status | translate }}</span>
            </div>
            <div class="nowrap">
              <ng-container *ngIf="run.status === 'Draft'">
                <button mat-stroked-button type="button" (click)="regenerate()" [disabled]="busy"><mat-icon>refresh</mat-icon>{{ 'attPay.run.regenerate' | translate }}</button>
                <button mat-stroked-button color="warn" type="button" (click)="remove()" [disabled]="busy"><mat-icon>delete</mat-icon>{{ 'actions.delete' | translate }}</button>
                <button mat-flat-button color="primary" type="button" (click)="approve()" [disabled]="busy"><mat-icon>verified</mat-icon>{{ 'attPay.run.approve' | translate }}</button>
              </ng-container>
              <ng-container *ngIf="run.status === 'Approved'">
                <button mat-stroked-button type="button" (click)="reopen()" [disabled]="busy"><mat-icon>lock_open</mat-icon>{{ 'attPay.run.reopen' | translate }}</button>
              </ng-container>
              <ng-container *ngIf="run.status === 'Approved' || run.status === 'PartiallySent'">
                <mat-checkbox [(ngModel)]="activate" color="primary" class="m-x-8">{{ 'attPay.run.activate' | translate }}</mat-checkbox>
                <button mat-flat-button color="primary" type="button" (click)="send()" [disabled]="busy"><mat-icon>send</mat-icon>{{ (run.status === 'PartiallySent' ? 'attPay.run.resend' : 'attPay.run.send') | translate }}</button>
              </ng-container>
            </div>
          </div>

          <div class="stats">
            <div><small class="muted-text">{{ 'attPay.run.employees' | translate }}</small><strong>{{ run.employees }}</strong></div>
            <div><small class="muted-text">{{ 'attPay.run.deductions' | translate }}</small><strong>{{ run.totalDeductions | number: '1.2-2' }}</strong></div>
            <div><small class="muted-text">{{ 'attPay.run.earnings' | translate }}</small><strong>{{ run.totalEarnings | number: '1.2-2' }}</strong></div>
            <div><small class="muted-text">{{ 'attPay.run.generatedBy' | translate }}</small><strong>{{ run.generatedByName || '—' }}</strong><small class="muted-text">{{ run.generatedAt | date: 'short' }}</small></div>
            <div *ngIf="run.approvedAt"><small class="muted-text">{{ 'attPay.run.approvedBy' | translate }}</small><strong>{{ run.approvedByName || '—' }}</strong><small class="muted-text">{{ run.approvedAt | date: 'short' }}</small></div>
          </div>

          <div class="ess-note m-b-12" *ngIf="result">
            <div>{{ 'attPay.run.resultText' | translate: { employees: result.employees, lines: result.lines, kept: result.keptAdjustments } }}</div>
            <div *ngIf="result.noSalary.length"><b>{{ 'attPay.run.noSalary' | translate: { n: result.noSalary.length } }}</b> {{ result.noSalary.join('، ') }}</div>
            <div *ngIf="result.noCode.length"><b>{{ 'attPay.run.noCode' | translate: { n: result.noCode.length } }}</b> {{ result.noCode.join('، ') }}</div>
            <div *ngIf="result.notApproved.length">
              <b>{{ 'attPay.run.notApproved' | translate: { n: result.notApproved.length } }}</b>
              <button mat-button type="button" (click)="showNotApproved = !showNotApproved">{{ (showNotApproved ? 'actions.hide' : 'actions.show') | translate }}</button>
              <div *ngIf="showNotApproved"><small>{{ result.notApproved.join('، ') }}</small></div>
            </div>
          </div>

          <div class="filters">
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>{{ 'actions.search' | translate }}</mat-label>
              <input matInput [(ngModel)]="search" />
            </mat-form-field>
          </div>

          <div class="table-responsive">
            <table mat-table [dataSource]="filteredLines" class="w-100" [hidden]="!run.lines.length">
              <ng-container matColumnDef="employee">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.employee' | translate }}</th>
                <td mat-cell *matCellDef="let l"><div class="worker">{{ l.workerName }}</div><small class="muted-text" dir="ltr">{{ l.workerCode }}</small></td>
              </ng-container>
              <ng-container matColumnDef="payCode">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.rule.payCode' | translate }}</th>
                <td mat-cell *matCellDef="let l">
                  <span dir="ltr">{{ l.payCode }}</span>
                  <span class="ess-chip m-l-8" [class.muted]="l.type === 'Earning'">{{ 'attPay.payType.' + l.type | translate }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="events">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.events' | translate }}</th>
                <td mat-cell *matCellDef="let l"><small>{{ l.notes }}</small></td>
              </ng-container>
              <ng-container matColumnDef="qty">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.qty' | translate }}</th>
                <td mat-cell *matCellDef="let l" class="num">
                  <span *ngIf="l.days">{{ l.days | number: '1.0-2' }} {{ 'attPay.days' | translate }}</span>
                  <span *ngIf="l.minutes"> {{ l.minutes }} {{ 'attPay.min' | translate }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="dayValue">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.dayValue' | translate }}</th>
                <td mat-cell *matCellDef="let l" class="num">{{ l.dayValue | number: '1.2-2' }}</td>
              </ng-container>
              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.amount' | translate }}</th>
                <td mat-cell *matCellDef="let l" class="num">
                  <span [class.strike]="l.isExcluded">{{ l.amount | number: '1.2-2' }}</span>
                  <small class="muted-text" *ngIf="l.isAdjusted"><br />{{ 'attPay.line.calculated' | translate }} {{ l.calculatedAmount | number: '1.2-2' }}</small>
                </td>
              </ng-container>
              <ng-container matColumnDef="erp">
                <th mat-header-cell *matHeaderCellDef>{{ 'attPay.run.erp' | translate }}</th>
                <td mat-cell *matCellDef="let l">
                  <span class="ess-chip" [ngClass]="erpClass(l.erpStatus)" [matTooltip]="l.erpMessage || ''">{{ 'attPay.erp.' + l.erpStatus | translate }}</span>
                  <small class="muted-text" *ngIf="l.erpTransactionCodeId" dir="ltr"><br />{{ l.erpTransactionCodeId }}</small>
                  <small class="text-danger" *ngIf="l.erpStatus === 'Failed' && l.erpMessage"><br />{{ l.erpMessage }}</small>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let l" class="nowrap">
                  <button mat-icon-button type="button" (click)="openLine(l)" [matTooltip]="(run.status === 'Draft' ? 'actions.edit' : 'actions.view') | translate">
                    <mat-icon>{{ run.status === 'Draft' ? 'edit' : 'visibility' }}</mat-icon>
                  </button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="lineCols"></tr>
              <tr mat-row *matRowDef="let r; columns: lineCols" [class.muted-row]="r.isExcluded"></tr>
            </table>
          </div>
          <div class="empty" *ngIf="!loading && !run.lines.length">{{ 'attPay.run.noLines' | translate }}</div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./shifts.scss'],
})
export class PayrollRunsComponent implements OnInit {
  runs: PayrollRun[] = [];
  run: PayrollRunDetails | null = null;
  result: GenerateResult | null = null;
  loading = false;
  busy = false;
  activate = false;
  showNotApproved = false;
  search = '';
  readonly years: number[];
  readonly months = Array.from({ length: 12 }, (_, i) => i + 1);
  year: number;
  genMonth: number;
  readonly runCols = ['month', 'status', 'employees', 'deductions', 'earnings', 'erp', 'actions'];
  readonly lineCols = ['employee', 'payCode', 'events', 'qty', 'dayValue', 'amount', 'erp', 'actions'];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {
    // default: last month
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    this.year = d.getFullYear();
    this.genMonth = d.getMonth() + 1;
    const now = new Date().getFullYear();
    this.years = [now, now - 1, now - 2];
  }

  get filteredLines(): PayrollLine[] {
    const s = this.search.trim().toLowerCase();
    const lines = this.run?.lines ?? [];
    return !s ? lines : lines.filter((l) => `${l.workerName} ${l.workerCode} ${l.payCode}`.toLowerCase().includes(s));
  }

  ngOnInit(): void {
    this.load();
  }

  pad(n: number): string {
    return String(n).padStart(2, '0');
  }

  statusClass(s: string): string {
    return s === 'Sent' ? 'success' : s === 'PartiallySent' ? 'danger' : s === 'Draft' ? 'muted' : '';
  }

  erpClass(s: string): string {
    return s === 'Sent' ? 'success' : s === 'Failed' ? 'danger' : 'muted';
  }

  load(): void {
    this.loading = true;
    this.http.GET(AttendancePayrollController.runs, [{ key: 'year', value: this.year }]).subscribe((res) => {
      this.loading = false;
      this.runs = res.isSuccess && Array.isArray(res.data) ? res.data : [];
    });
  }

  open(id: number, keepResult = false): void {
    if (!keepResult) this.result = null;
    this.loading = true;
    this.http.GET(AttendancePayrollController.run, [{ key: 'id', value: id }]).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.run = res.data;
    });
  }

  back(): void {
    this.run = null;
    this.result = null;
    this.search = '';
    this.load();
  }

  async generate(): Promise<void> {
    const existing = this.runs.find((r) => r.year === this.year && r.month === this.genMonth);
    const key = existing ? 'attPay.run.confirmRegenerate' : 'attPay.run.confirmGenerate';
    if (!(await this.alert.confirm(key, { month: `${this.year}-${this.pad(this.genMonth)}` }))) return;
    this.doGenerate(this.year, this.genMonth);
  }

  async regenerate(): Promise<void> {
    if (!this.run) return;
    if (!(await this.alert.confirm('attPay.run.confirmRegenerate', { month: `${this.run.year}-${this.pad(this.run.month)}` }))) return;
    this.doGenerate(this.run.year, this.run.month);
  }

  private doGenerate(year: number, month: number): void {
    this.busy = true;
    this.http.POST(AttendancePayrollController.generate, { year, month }).subscribe((res) => {
      this.busy = false;
      if (!this.alert.fromResponse(res, 'attPay.run.generated')) return;
      this.result = res.data as GenerateResult;
      this.showNotApproved = false;
      this.open(this.result.runId, true);
    });
  }

  async approve(): Promise<void> {
    if (!this.run || !(await this.alert.confirm('attPay.run.confirmApprove'))) return;
    this.action(AttendancePayrollController.approve, 'attPay.run.approved');
  }

  async reopen(): Promise<void> {
    if (!this.run || !(await this.alert.confirm('attPay.run.confirmReopen'))) return;
    this.action(AttendancePayrollController.reopen, 'attPay.run.reopened');
  }

  async remove(): Promise<void> {
    if (!this.run || !(await this.alert.confirm('attPay.run.confirmDelete', { name: this.run.runNumber }, 'actions.delete', true))) return;
    this.busy = true;
    this.http.POST(AttendancePayrollController.deleteRun, { id: this.run.id }).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.back();
    });
  }

  async send(): Promise<void> {
    if (!this.run) return;
    const key = this.activate ? 'attPay.run.confirmSendActivate' : 'attPay.run.confirmSend';
    if (!(await this.alert.confirm(key))) return;
    const id = this.run.id;
    this.busy = true;
    this.http.POST(AttendancePayrollController.send, { id, activate: this.activate }).subscribe((res) => {
      this.busy = false;
      this.alert.fromResponse(res, 'attPay.run.sent');
      this.open(id, true);   // refusals are shown on their lines
    });
  }

  private action(url: string, successKey: string): void {
    const id = this.run!.id;
    this.busy = true;
    this.http.POST(url, { id }).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, successKey)) this.open(id, true);
    });
  }

  openLine(l: PayrollLine): void {
    if (!this.run) return;
    this.dialog.open(PayrollLineDialogComponent, { data: { line: l, editable: this.run.status === 'Draft' }, width: '880px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.open(this.run!.id, true));
  }
}
