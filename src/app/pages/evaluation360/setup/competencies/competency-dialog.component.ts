import { Component, Inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EvalCompetency } from '../../evaluation360.models';

@Component({
  selector: 'app-e360-competency-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data?.id ? 'evaluation.competencies.editCompetency' : 'evaluation.competencies.addCompetency') | translate }}</h2>
    <mat-dialog-content [formGroup]="form">
      <div class="ess-form-grid">
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.competencies.nameEn' | translate }}</mat-label>
          <input matInput formControlName="name" maxlength="150" required />
          <mat-error>{{ 'errorMsg.This field is required' | translate }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.competencies.nameAr' | translate }}</mat-label>
          <input matInput formControlName="nameAr" maxlength="150" dir="rtl" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'evaluation.common.description' | translate }}</mat-label>
          <textarea matInput formControlName="description" rows="3" maxlength="1000"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.common.order' | translate }}</mat-label>
          <input matInput type="number" formControlName="sortOrder" />
        </mat-form-field>
        <mat-slide-toggle formControlName="isActive" color="primary" class="m-t-12">{{ 'evaluation.common.active' | translate }}</mat-slide-toggle>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class CompetencyDialogComponent {
  form = this.fb.group({
    id: [this.data?.id ?? 0],
    name: [this.data?.name ?? '', Validators.required],
    nameAr: [this.data?.nameAr ?? ''],
    description: [this.data?.description ?? ''],
    sortOrder: [this.data?.sortOrder ?? 1],
    isActive: [this.data?.isActive ?? true],
  });

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: Partial<EvalCompetency>,
    private fb: FormBuilder,
    private ref: MatDialogRef<CompetencyDialogComponent>
  ) {}

  save(): void {
    if (this.form.valid) this.ref.close(this.form.value);
  }
}
