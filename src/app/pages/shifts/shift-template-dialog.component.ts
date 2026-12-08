import { Component, Inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ShiftRotationController } from 'src/base/APIs/ShiftRotationController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { SHIFT_COLORS, ShiftTemplate, hm } from './shifts.models';

/** Add / edit a shift (times, grace, flexible start, colour). */
@Component({
  selector: 'app-shift-template-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'shifts.template.edit' : 'shifts.template.add') | translate }}</h2>
    <mat-dialog-content [formGroup]="form" class="shift-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.template.name' | translate }}</mat-label>
          <input matInput formControlName="name" maxlength="100" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.template.code' | translate }}</mat-label>
          <input matInput formControlName="code" maxlength="20" />
          <mat-hint>{{ 'shifts.template.codeHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.template.start' | translate }}</mat-label>
          <input matInput type="time" formControlName="startTime" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.template.end' | translate }}</mat-label>
          <input matInput type="time" formControlName="endTime" required />
          <mat-hint *ngIf="endsNextDay">{{ 'shifts.template.nextDay' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.template.grace' | translate }}</mat-label>
          <input matInput type="number" min="0" max="180" formControlName="graceMinutes" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.template.flex' | translate }}</mat-label>
          <input matInput type="number" min="0" max="240" formControlName="flexMinutes" />
          <mat-hint>{{ 'shifts.template.flexHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.template.autoCheckOut' | translate }}</mat-label>
          <input matInput type="time" formControlName="autoCheckOutTime" />
        </mat-form-field>
        <div class="duration">
          <span class="muted-text">{{ 'shifts.template.duration' | translate }}</span>
          <strong dir="ltr">{{ duration }}</strong>
        </div>
      </div>

      <div class="colors">
        <span class="muted-text">{{ 'shifts.template.color' | translate }}</span>
        <button type="button" *ngFor="let c of colors" class="swatch" [style.background]="c"
          [class.on]="form.value.color === c" (click)="form.patchValue({ color: c })" [attr.aria-label]="c"></button>
      </div>
      <mat-checkbox formControlName="isActive" color="primary">{{ 'shifts.active' | translate }}</mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./shifts.scss'],
})
export class ShiftTemplateDialogComponent {
  readonly colors = SHIFT_COLORS;
  saving = false;
  form = this.fb.group({
    name: [this.data?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    code: [this.data?.code ?? ''],
    startTime: [this.data?.startTime ?? '08:00', Validators.required],
    endTime: [this.data?.endTime ?? '16:00', Validators.required],
    graceMinutes: [this.data?.graceMinutes ?? 0, [Validators.min(0), Validators.max(180)]],
    flexMinutes: [this.data?.flexMinutes ?? 0, [Validators.min(0), Validators.max(240)]],
    autoCheckOutTime: [this.data?.autoCheckOutTime ?? ''],
    color: [this.data?.color ?? SHIFT_COLORS[0]],
    isActive: [this.data?.isActive ?? true],
  });

  constructor(
    private fb: FormBuilder,
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<ShiftTemplateDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ShiftTemplate | null
  ) {}

  private minutes(v?: string | null): number | null {
    if (!v || !/^\d{2}:\d{2}/.test(v)) return null;
    return +v.substring(0, 2) * 60 + +v.substring(3, 5);
  }

  get endsNextDay(): boolean {
    const s = this.minutes(this.form.value.startTime), e = this.minutes(this.form.value.endTime);
    return s != null && e != null && e <= s;
  }

  get duration(): string {
    const s = this.minutes(this.form.value.startTime), e = this.minutes(this.form.value.endTime);
    if (s == null || e == null || s === e) return '—';
    return hm(e > s ? e - s : e + 1440 - s);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving) return;
    const v = this.form.getRawValue();
    const body = { ...v, id: this.data?.id ?? null, code: v.code?.trim() || null, autoCheckOutTime: v.autoCheckOutTime || null };
    this.saving = true;
    this.http.POST(ShiftRotationController.saveTemplate, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res)) this.ref.close(true);
    });
  }
}
