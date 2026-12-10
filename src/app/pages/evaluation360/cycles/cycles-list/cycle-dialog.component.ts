import { DatePipe } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EvalCycle } from '../../evaluation360.models';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { HttpService } from 'src/base/services/http.service';

const endAfterStart = (g: AbstractControl): ValidationErrors | null => {
  const s = g.get('startDate')?.value, e = g.get('endDate')?.value;
  return s && e && new Date(e) < new Date(s) ? { endBeforeStart: true } : null;
};

@Component({
  selector: 'app-e360-cycle-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data?.id ? 'evaluation.cycles.editCycle' : 'evaluation.cycles.addCycle') | translate }}</h2>
    <mat-dialog-content [formGroup]="form">
      <div class="ess-form-grid">
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'evaluation.common.name' | translate }}</mat-label>
          <input matInput formControlName="name" maxlength="150" required [placeholder]="'evaluation.cycles.namePlaceholder' | translate" />
          <mat-error>{{ 'errorMsg.This field is required' | translate }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'shared.from' | translate }}</mat-label>
          <input matInput [matDatepicker]="from" formControlName="startDate" required />
          <mat-datepicker-toggle matSuffix [for]="from"></mat-datepicker-toggle>
          <mat-datepicker #from></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'shared.to' | translate }}</mat-label>
          <input matInput [matDatepicker]="to" formControlName="endDate" required />
          <mat-datepicker-toggle matSuffix [for]="to"></mat-datepicker-toggle>
          <mat-datepicker #to></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.cycles.ratingScale' | translate }}</mat-label>
          <mat-select formControlName="ratingScale">
            <mat-option [value]="4">1 – 4</mat-option>
            <mat-option [value]="5">1 – 5</mat-option>
            <mat-option [value]="10">1 – 10</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.cycles.anonymityThreshold' | translate }}</mat-label>
          <input matInput type="number" min="1" max="20" formControlName="minRatersToShow" />
          <mat-hint>{{ 'evaluation.cycles.anonymityHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'evaluation.cycles.instructions' | translate }}</mat-label>
          <textarea matInput formControlName="description" rows="3" maxlength="1000"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'perfEval.goalCycle' | translate }}</mat-label>
          <mat-select formControlName="goalCycleId">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let g of goalCycles" [value]="g.id">{{ g.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'perfEval.goalsWeight' | translate }}</mat-label>
          <input matInput type="number" min="0" max="100" formControlName="goalsWeight" />
          <span matTextSuffix>%</span>
        </mat-form-field>
        <div class="ess-note ess-span-all" *ngIf="form.value.goalCycleId">{{ 'perfEval.goalsHint' | translate }}</div>
        <mat-slide-toggle formControlName="showResultsToEmployee" color="primary" class="ess-span-all">
          {{ 'evaluation.cycles.showResultsToEmployee' | translate }}
        </mat-slide-toggle>
      </div>
      <div class="ess-note error m-t-12" *ngIf="form.errors?.['endBeforeStart']">{{ 'evaluation.cycles.endBeforeStart' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class CycleDialogComponent {
  form = this.fb.group(
    {
      id: [this.data?.id ?? 0],
      name: [this.data?.name ?? '', Validators.required],
      description: [this.data?.description ?? ''],
      startDate: [this.data ? new Date(this.data.startDate) : new Date(), Validators.required],
      endDate: [this.data ? new Date(this.data.endDate) : new Date(Date.now() + 14 * 86400000), Validators.required],
      ratingScale: [{ value: this.data?.ratingScale ?? 5, disabled: !!this.data && this.data.status !== 'Draft' }],
      minRatersToShow: [this.data?.minRatersToShow ?? 3, [Validators.required, Validators.min(1)]],
      showResultsToEmployee: [this.data?.showResultsToEmployee ?? true],
      goalCycleId: [this.data?.goalCycleId ?? null],
      goalsWeight: [this.data?.goalsWeight ?? 0, [Validators.min(0), Validators.max(100)]],
    },
    { validators: endAfterStart }
  );

  /** goal cycles whose plan scores can be part of the final score */
  goalCycles: { id: number; name: string }[] = [];

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: EvalCycle | null,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private ref: MatDialogRef<CycleDialogComponent>,
    http: HttpService
  ) {
    http.GET(PerformanceController.goalCycles).subscribe((r) => (this.goalCycles = r?.isSuccess && Array.isArray(r.data) ? r.data : []));
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({
      ...v,
      startDate: this.datePipe.transform(v.startDate, 'yyyy-MM-dd'),
      endDate: this.datePipe.transform(v.endDate, 'yyyy-MM-dd'),
      goalsWeight: v.goalCycleId ? +(v.goalsWeight ?? 0) : 0,
    });
  }
}
