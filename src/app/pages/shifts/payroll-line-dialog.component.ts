import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AttendancePayrollController } from 'src/base/APIs/AttendancePayrollController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PayrollEvent, PayrollLine, usesMinutes } from './attendance-payroll.models';

/** One employee + pay code of the month: the days and rules behind it, and HR's amount / exclusion (draft only). */
@Component({
  selector: 'app-payroll-line-dialog',
  template: `
    <h2 mat-dialog-title>
      {{ data.line.workerName }} <small class="muted-text" dir="ltr">{{ data.line.workerCode }}</small> —
      <span dir="ltr">{{ data.line.payCode }}</span>
    </h2>
    <mat-dialog-content class="shift-form">
      <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
      <div class="table-responsive">
        <table mat-table [dataSource]="events" class="w-100" [hidden]="!events.length">
          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.date' | translate }}</th>
            <td mat-cell *matCellDef="let e" class="num">{{ e.date | date: 'EEE d/M' }}</td>
          </ng-container>
          <ng-container matColumnDef="event">
            <th mat-header-cell *matHeaderCellDef>{{ 'attPay.rule.event' | translate }}</th>
            <td mat-cell *matCellDef="let e">
              {{ 'attPay.event.' + e.eventType | translate }}
              <small class="muted-text" *ngIf="usesMinutes(e.eventType)">({{ e.eventMinutes }} {{ 'attPay.min' | translate }})</small>
            </td>
          </ng-container>
          <ng-container matColumnDef="rule">
            <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.rule' | translate }}</th>
            <td mat-cell *matCellDef="let e">{{ e.ruleName }} <small class="muted-text">· {{ 'attPay.rule.occurrenceN' | translate: { n: e.occurrence } }}</small></td>
          </ng-container>
          <ng-container matColumnDef="charge">
            <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.charge' | translate }}</th>
            <td mat-cell *matCellDef="let e"><small>{{ 'attPay.actionText.' + e.action | translate: { v: e.value } }}</small></td>
          </ng-container>
          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef>{{ 'attPay.line.amount' | translate }}</th>
            <td mat-cell *matCellDef="let e" class="num">{{ e.amount | number: '1.2-2' }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let r; columns: cols"></tr>
        </table>
      </div>

      <div class="stats m-t-12">
        <div><small class="muted-text">{{ 'attPay.line.dayValue' | translate }}</small><strong>{{ data.line.dayValue | number: '1.2-2' }}</strong></div>
        <div><small class="muted-text">{{ 'attPay.line.calculated' | translate }}</small><strong>{{ data.line.calculatedAmount | number: '1.2-2' }}</strong></div>
        <div *ngIf="data.line.erpTransactionCodeId"><small class="muted-text">D365</small><strong dir="ltr">{{ data.line.erpTransactionCodeId }}</strong></div>
      </div>
      <div class="ess-note m-t-8" *ngIf="data.line.erpMessage">{{ data.line.erpMessage }}</div>

      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.line.amount' | translate }}</mat-label>
          <input matInput type="number" min="0" step="0.01" [(ngModel)]="amount" [disabled]="!data.editable" />
          <mat-hint *ngIf="amount !== data.line.calculatedAmount">{{ 'attPay.line.adjustedHint' | translate }}</mat-hint>
        </mat-form-field>
        <div class="flex-center">
          <mat-checkbox [(ngModel)]="isExcluded" color="primary" [disabled]="!data.editable">{{ 'attPay.line.exclude' | translate }}</mat-checkbox>
        </div>
      </div>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100 m-t-8">
        <mat-label>{{ 'attPay.line.notes' | translate }}</mat-label>
        <textarea matInput rows="2" maxlength="500" [(ngModel)]="notes" [disabled]="!data.editable"></textarea>
        <mat-hint>{{ 'attPay.line.notesHint' | translate }}</mat-hint>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ (data.editable ? 'actions.cancel' : 'actions.close') | translate }}</button>
      <button mat-stroked-button type="button" *ngIf="data.editable && amount !== data.line.calculatedAmount" (click)="amount = data.line.calculatedAmount">
        {{ 'attPay.line.useCalculated' | translate }}
      </button>
      <button mat-flat-button color="primary" type="button" *ngIf="data.editable" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./shifts.scss'],
})
export class PayrollLineDialogComponent implements OnInit {
  events: PayrollEvent[] = [];
  loading = false;
  saving = false;
  usesMinutes = usesMinutes;
  amount: number;
  isExcluded: boolean;
  notes: string;
  readonly cols = ['date', 'event', 'rule', 'charge', 'amount'];

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<PayrollLineDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { line: PayrollLine; editable: boolean }
  ) {
    this.amount = data.line.amount;
    this.isExcluded = data.line.isExcluded;
    this.notes = data.line.notes ?? '';
  }

  ngOnInit(): void {
    this.loading = true;
    this.http.GET(AttendancePayrollController.lineEvents, [{ key: 'lineId', value: this.data.line.id }]).subscribe((res) => {
      this.loading = false;
      this.events = res.isSuccess && Array.isArray(res.data) ? res.data : [];
    });
  }

  save(): void {
    if (this.saving) return;
    if (this.amount == null || +this.amount < 0) {
      this.alert.error('attPay.line.badAmount');
      return;
    }
    this.saving = true;
    const body = { id: this.data.line.id, amount: +this.amount, isExcluded: this.isExcluded, notes: this.notes?.trim() || null };
    this.http.POST(AttendancePayrollController.updateLine, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res)) this.ref.close(true);
    });
  }
}
