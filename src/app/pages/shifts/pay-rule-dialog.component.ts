import { Component, Inject, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AttendancePayrollController } from 'src/base/APIs/AttendancePayrollController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AttendanceEventType, EVENT_TYPES, PayCode, PayRule, RULE_ACTIONS, RuleAction, usesMinutes } from './attendance-payroll.models';

/**
 * Add / edit a rule: an attendance event (late, early leave, absence…), its minute range, the pay code,
 * and what each occurrence in the month costs (the last step applies to later occurrences).
 */
@Component({
  selector: 'app-pay-rule-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.rule ? 'attPay.rule.edit' : 'attPay.rule.add') | translate }}</h2>
    <mat-dialog-content [formGroup]="form" class="shift-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.rule.name' | translate }}</mat-label>
          <input matInput formControlName="name" maxlength="100" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.rule.event' | translate }}</mat-label>
          <mat-select formControlName="eventType" required>
            <mat-option *ngFor="let e of events" [value]="e">{{ 'attPay.event.' + e | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <ng-container *ngIf="hasMinutes">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'attPay.rule.from' | translate }}</mat-label>
            <input matInput type="number" min="0" max="1440" formControlName="fromMinutes" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'attPay.rule.to' | translate }}</mat-label>
            <input matInput type="number" min="0" max="1440" formControlName="toMinutes" />
            <mat-hint>{{ 'attPay.rule.toHint' | translate }}</mat-hint>
          </mat-form-field>
        </ng-container>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'attPay.rule.payCode' | translate }}</mat-label>
          <mat-select formControlName="payCodeId" required>
            <mat-option *ngFor="let c of data.codes" [value]="c.id" [disabled]="!c.isActive">
              {{ c.code }} — {{ c.name }} ({{ 'attPay.payType.' + c.type | translate }})
            </mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <div class="ess-note m-b-12" *ngIf="hasMinutes">{{ 'attPay.rule.minutesNote.' + form.value.eventType | translate }}</div>

      <h4 class="m-t-8 m-b-8">{{ 'attPay.rule.steps' | translate }}</h4>
      <div class="muted-text m-b-8"><small>{{ 'attPay.rule.stepsHint' | translate }}</small></div>
      <div formArrayName="steps">
        <div class="step-row" *ngFor="let g of steps.controls; let i = index; let last = last" [formGroupName]="i">
          <span class="step-n">{{ 'attPay.rule.occurrenceN' | translate: { n: i + 1 } }}{{ last ? '+' : '' }}</span>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="grow">
            <mat-label>{{ 'attPay.rule.action' | translate }}</mat-label>
            <mat-select formControlName="action">
              <mat-option *ngFor="let a of actions" [value]="a">{{ 'attPay.action.' + a | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow" *ngIf="g.value.action !== 'None'">
            <mat-label>{{ 'attPay.valueLabel.' + g.value.action | translate }}</mat-label>
            <input matInput type="number" min="0" [max]="maxValue(g.value.action)" step="0.25" formControlName="value" />
          </mat-form-field>
          <button mat-icon-button type="button" (click)="steps.removeAt(i)" [disabled]="steps.length === 1" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
        </div>
      </div>
      <button mat-stroked-button type="button" (click)="addStep()" [disabled]="steps.length >= 10"><mat-icon>add</mat-icon>{{ 'attPay.rule.addStep' | translate }}</button>
      <div class="m-t-12">
        <mat-checkbox formControlName="isActive" color="primary">{{ 'shifts.active' | translate }}</mat-checkbox>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./shifts.scss'],
})
export class PayRuleDialogComponent implements OnInit {
  readonly events = EVENT_TYPES;
  readonly actions = RULE_ACTIONS;
  saving = false;
  private readonly rule = this.data.rule;
  form: FormGroup = this.fb.group({
    name: [this.rule?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    eventType: [this.rule?.eventType ?? 'Late', Validators.required],
    fromMinutes: [this.rule?.fromMinutes ?? 15, [Validators.min(0), Validators.max(1440)]],
    toMinutes: [this.rule?.toMinutes ?? null, [Validators.min(0), Validators.max(1440)]],
    payCodeId: [this.rule?.payCodeId ?? null, Validators.required],
    isActive: [this.rule?.isActive ?? true],
    steps: this.fb.array([]),
  });

  constructor(
    private fb: FormBuilder,
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<PayRuleDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { rule: PayRule | null; codes: PayCode[] }
  ) {}

  get steps(): FormArray {
    return this.form.get('steps') as FormArray;
  }

  get hasMinutes(): boolean {
    return usesMinutes(this.form.value.eventType as AttendanceEventType);
  }

  ngOnInit(): void {
    const steps = this.rule?.steps?.length ? [...this.rule.steps].sort((a, b) => a.occurrence - b.occurrence) : [{ occurrence: 1, action: 'DayPercent' as RuleAction, value: 10 }];
    steps.forEach((s) => this.addStep(s.action, s.value));
  }

  addStep(action: RuleAction = 'DayPercent', value = 0): void {
    const prev = this.steps.length ? this.steps.at(this.steps.length - 1).value : null;
    this.steps.push(this.fb.group({ action: [prev && !value ? prev.action : action], value: [value || (prev ? prev.value : 0), Validators.min(0)] }));
  }

  maxValue(a: RuleAction): number {
    return a === 'DayPercent' ? 100 : a === 'Days' ? 30 : 10;
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving) return;
    const v = this.form.getRawValue();
    const minutes = usesMinutes(v.eventType);
    const body = {
      id: this.rule?.id ?? null,
      name: v.name?.trim(),
      eventType: v.eventType,
      fromMinutes: minutes ? +v.fromMinutes || 0 : 0,
      toMinutes: minutes && v.toMinutes !== null && v.toMinutes !== '' ? +v.toMinutes : null,
      payCodeId: v.payCodeId,
      isActive: v.isActive,
      // steps are numbered by position: 1st, 2nd, … occurrence
      steps: v.steps.map((s: any, i: number) => ({ occurrence: i + 1, action: s.action, value: s.action === 'None' ? 0 : +s.value })),
    };
    this.saving = true;
    this.http.POST(AttendancePayrollController.saveRule, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res)) this.ref.close(true);
    });
  }
}
