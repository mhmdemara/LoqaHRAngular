import { Component, Inject, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AttendancePayrollController } from 'src/base/APIs/AttendancePayrollController';
import { SalaryCodeController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PayCode } from './attendance-payroll.models';

interface SalaryCodeOption {
  id: number;
  code: string;
  name: string;
  isBasic: boolean;
  isActive: boolean;
}

/**
 * Add / edit a pay code (like D365 MZYPayTransSetUp): the D365 transaction type, deduction or earning, and the
 * salary items with the % of each that makes the day value (Σ item × % / days of the month).
 */
@Component({
  selector: 'app-pay-code-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'attPay.code.edit' : 'attPay.code.add') | translate }}</h2>
    <mat-dialog-content [formGroup]="form" class="shift-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.code.code' | translate }}</mat-label>
          <input matInput formControlName="code" maxlength="20" required dir="ltr" />
          <mat-hint>{{ 'attPay.code.codeHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.code.name' | translate }}</mat-label>
          <input matInput formControlName="name" maxlength="100" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.code.type' | translate }}</mat-label>
          <mat-select formControlName="type">
            <mat-option value="Deduction">{{ 'attPay.payType.Deduction' | translate }}</mat-option>
            <mat-option value="Earning">{{ 'attPay.payType.Earning' | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.code.rate' | translate }}</mat-label>
          <input matInput type="number" min="0.01" max="10" step="0.05" formControlName="rate" />
          <mat-hint>{{ 'attPay.code.rateHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.code.monthDays' | translate }}</mat-label>
          <input matInput type="number" min="1" max="31" formControlName="monthDays" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.code.maxDays' | translate }}</mat-label>
          <input matInput type="number" min="0" max="31" step="0.5" formControlName="maxDaysPerMonth" />
          <mat-hint>{{ 'attPay.code.maxDaysHint' | translate }}</mat-hint>
        </mat-form-field>
      </div>

      <h4 class="m-t-16 m-b-8">{{ 'attPay.code.items' | translate }}</h4>
      <div class="muted-text m-b-8"><small>{{ 'attPay.code.itemsHint' | translate }}</small></div>
      <div formArrayName="lines">
        <div class="step-row" *ngFor="let g of lines.controls; let i = index" [formGroupName]="i">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="grow">
            <mat-label>{{ 'attPay.code.salaryItem' | translate }}</mat-label>
            <mat-select formControlName="salaryCodeId" required>
              <mat-option *ngFor="let s of salaryCodes" [value]="s.id" [disabled]="!s.isActive || taken(s.id, i)">{{ s.name }} ({{ s.code }})</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
            <mat-label>%</mat-label>
            <input matInput type="number" min="0.01" max="100" formControlName="percent" required />
          </mat-form-field>
          <button mat-icon-button type="button" (click)="lines.removeAt(i)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
        </div>
      </div>
      <button mat-stroked-button type="button" (click)="addLine()" [disabled]="lines.length >= salaryCodes.length"><mat-icon>add</mat-icon>{{ 'attPay.code.addItem' | translate }}</button>

      <div class="ess-note m-t-12">
        {{ 'attPay.code.example' | translate: { pct: percentSum, days: form.value.monthDays || 30 } }}
      </div>
      <mat-checkbox formControlName="isActive" color="primary" class="m-t-12">{{ 'shifts.active' | translate }}</mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./shifts.scss'],
})
export class PayCodeDialogComponent implements OnInit {
  salaryCodes: SalaryCodeOption[] = [];
  saving = false;
  form: FormGroup = this.fb.group({
    code: [this.data?.code ?? '', [Validators.required, Validators.maxLength(20)]],
    name: [this.data?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    type: [this.data?.type ?? 'Deduction', Validators.required],
    rate: [this.data?.rate ?? 1, [Validators.required, Validators.min(0.01), Validators.max(10)]],
    monthDays: [this.data?.monthDays ?? 30, [Validators.required, Validators.min(1), Validators.max(31)]],
    maxDaysPerMonth: [this.data?.maxDaysPerMonth ?? null, [Validators.min(0), Validators.max(31)]],
    isActive: [this.data?.isActive ?? true],
    lines: this.fb.array([]),
  });

  constructor(
    private fb: FormBuilder,
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<PayCodeDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PayCode | null
  ) {}

  get lines(): FormArray {
    return this.form.get('lines') as FormArray;
  }

  /** e.g. "200%" when basic 100% + housing 100% */
  get percentSum(): string {
    const sum = this.lines.controls.reduce((t, g) => t + (+g.value.percent || 0), 0);
    return `${Math.round(sum * 100) / 100}%`;
  }

  ngOnInit(): void {
    (this.data?.lines ?? []).forEach((l) => this.addLine(l.salaryCodeId, l.percent));
    this.http.GET(SalaryCodeController.getall).subscribe((res) => {
      this.salaryCodes = res.isSuccess && Array.isArray(res.data) ? res.data : [];
      // a new code starts with the basic salary at 100%
      if (!this.data && !this.lines.length) {
        const basic = this.salaryCodes.find((s) => s.isBasic && s.isActive);
        if (basic) this.addLine(basic.id, 100);
      }
    });
  }

  addLine(salaryCodeId: number | null = null, percent = 100): void {
    this.lines.push(this.fb.group({
      salaryCodeId: [salaryCodeId, Validators.required],
      percent: [percent, [Validators.required, Validators.min(0.01), Validators.max(100)]],
    }));
  }

  taken(id: number, index: number): boolean {
    return this.lines.controls.some((g, i) => i !== index && g.value.salaryCodeId === id);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving) return;
    if (!this.lines.length) {
      this.alert.error('attPay.code.needItem');
      return;
    }
    const v = this.form.getRawValue();
    const body = {
      ...v,
      id: this.data?.id ?? null,
      code: (v.code || '').trim().toUpperCase(),
      maxDaysPerMonth: v.maxDaysPerMonth ? +v.maxDaysPerMonth : null,
      lines: v.lines.map((l: any) => ({ salaryCodeId: l.salaryCodeId, percent: +l.percent })),
    };
    this.saving = true;
    this.http.POST(AttendancePayrollController.savePayCode, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res)) this.ref.close(true);
    });
  }
}
