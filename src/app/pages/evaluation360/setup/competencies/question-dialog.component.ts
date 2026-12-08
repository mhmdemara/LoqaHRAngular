import { Component, Inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EvalCompetency, EvalQuestion } from '../../evaluation360.models';

@Component({
  selector: 'app-e360-question-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.question?.id ? 'evaluation.competencies.editQuestion' : 'evaluation.competencies.addQuestion') | translate }}</h2>
    <mat-dialog-content [formGroup]="form">
      <div class="ess-form-grid">
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'evaluation.competencies.questionEn' | translate }}</mat-label>
          <textarea matInput formControlName="text" rows="2" maxlength="1000" required></textarea>
          <mat-error>{{ 'errorMsg.This field is required' | translate }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'evaluation.competencies.questionAr' | translate }}</mat-label>
          <textarea matInput formControlName="textAr" rows="2" maxlength="1000" dir="rtl"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.competencies.competency' | translate }}</mat-label>
          <mat-select formControlName="competencyId">
            <mat-option *ngFor="let c of data.competencies" [value]="c.id">{{ c.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.competencies.answerType' | translate }}</mat-label>
          <mat-select formControlName="questionType">
            <mat-option value="Rating">{{ 'evaluation.questionTypes.Rating' | translate }}</mat-option>
            <mat-option value="Text">{{ 'evaluation.questionTypes.Text' | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'evaluation.common.order' | translate }}</mat-label>
          <input matInput type="number" formControlName="sortOrder" />
        </mat-form-field>
        <div class="d-flex align-items-center" style="gap: 16px">
          <mat-slide-toggle formControlName="isRequired" color="primary">{{ 'evaluation.competencies.required' | translate }}</mat-slide-toggle>
          <mat-slide-toggle formControlName="isActive" color="primary">{{ 'evaluation.common.active' | translate }}</mat-slide-toggle>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class QuestionDialogComponent {
  form = this.fb.group({
    id: [this.data.question?.id ?? 0],
    competencyId: [this.data.question?.competencyId, Validators.required],
    text: [this.data.question?.text ?? '', Validators.required],
    textAr: [this.data.question?.textAr ?? ''],
    questionType: [this.data.question?.questionType ?? 'Rating'],
    isRequired: [this.data.question?.isRequired ?? true],
    sortOrder: [this.data.question?.sortOrder ?? 1],
    isActive: [this.data.question?.isActive ?? true],
  });

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { question: Partial<EvalQuestion>; competencies: EvalCompetency[] },
    private fb: FormBuilder,
    private ref: MatDialogRef<QuestionDialogComponent>
  ) {}

  save(): void {
    if (this.form.valid) this.ref.close(this.form.value);
  }
}
