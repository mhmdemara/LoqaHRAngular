import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ShiftRotationController } from 'src/base/APIs/ShiftRotationController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { ShiftRotation, ShiftTemplate, textOn } from './shifts.models';

export interface RotationDialogData {
  rotation: ShiftRotation | null;
  templates: ShiftTemplate[];
}

/** Add / edit a rotation: the cycle length, then a shift or a day off for each day of the cycle. */
@Component({
  selector: 'app-rotation-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.rotation ? 'shifts.rotation.edit' : 'shifts.rotation.add') | translate }}</h2>
    <mat-dialog-content class="shift-form">
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.rotation.name' | translate }}</mat-label>
          <input matInput [(ngModel)]="name" maxlength="100" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.rotation.cycleDays' | translate }}</mat-label>
          <input matInput type="number" min="1" max="56" [ngModel]="days.length" (ngModelChange)="resize($event)"
            [disabled]="locked" />
          <mat-hint *ngIf="locked">{{ 'shifts.rotation.cycleLocked' | translate }}</mat-hint>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'shifts.rotation.description' | translate }}</mat-label>
        <input matInput [(ngModel)]="description" maxlength="300" />
      </mat-form-field>

      <div class="quick">
        <span class="muted-text">{{ 'shifts.rotation.quick' | translate }}</span>
        <button mat-stroked-button type="button" (click)="preset(5, 2)">5 / 2</button>
        <button mat-stroked-button type="button" (click)="preset(4, 4)">4 / 4</button>
        <button mat-stroked-button type="button" (click)="preset(6, 1)">6 / 1</button>
        <button mat-stroked-button type="button" (click)="preset(2, 2)">2 / 2</button>
      </div>

      <div class="brush">
        <span class="muted-text">{{ 'shifts.rotation.brush' | translate }}</span>
        <button type="button" class="chip" [class.on]="brush === null" (click)="brush = null">{{ 'shifts.off' | translate }}</button>
        <button type="button" class="chip" *ngFor="let t of activeTemplates" [class.on]="brush === t.id"
          [style.background]="brush === t.id ? t.color : null" [style.color]="brush === t.id ? textOn(t.color) : null"
          (click)="brush = t.id">
          {{ t.code || t.name }} <small dir="ltr">{{ t.startTime }}-{{ t.endTime }}</small>
        </button>
      </div>

      <div class="cycle">
        <button type="button" *ngFor="let d of days; let i = index; trackBy: track" class="cycle-day"
          [style.background]="color(d)" [style.color]="textOn(color(d))" (click)="days[i] = brush"
          [matTooltip]="label(d)">
          <span class="n">{{ i + 1 }}</span>
          <span class="c">{{ short(d) }}</span>
        </button>
      </div>
      <div class="muted-text summary">{{ 'shifts.rotation.summary' | translate: { work: workingDays, off: days.length - workingDays } }}</div>

      <mat-checkbox [(ngModel)]="isActive" color="primary">{{ 'shifts.active' | translate }}</mat-checkbox>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./shifts.scss'],
})
export class RotationDialogComponent {
  name = this.data.rotation?.name ?? '';
  description = this.data.rotation?.description ?? '';
  isActive = this.data.rotation?.isActive ?? true;
  days: (number | null)[] = this.data.rotation ? [...this.data.rotation.days] : Array(7).fill(null);
  /** what a click on a day sets */
  brush: number | null = null;
  saving = false;
  error = '';
  textOn = textOn;
  readonly locked = (this.data.rotation?.activeAssignments ?? 0) > 0;
  readonly activeTemplates = this.data.templates.filter((t) => t.isActive);
  private readonly byId = new Map(this.data.templates.map((t) => [t.id, t]));

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<RotationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: RotationDialogData
  ) {
    this.brush = this.activeTemplates[0]?.id ?? null;
  }

  get workingDays(): number {
    return this.days.filter((d) => d != null).length;
  }

  track = (i: number) => i;

  color(id: number | null): string | undefined {
    return id == null ? undefined : this.byId.get(id)?.color;
  }

  short(id: number | null): string {
    if (id == null) return '—';
    const t = this.byId.get(id);
    return t ? t.code || t.name.substring(0, 2) : '?';
  }

  label(id: number | null): string {
    if (id == null) return '';
    const t = this.byId.get(id);
    return t ? `${t.name} ${t.startTime}-${t.endTime}` : '';
  }

  resize(n: number): void {
    const size = Math.max(1, Math.min(56, Math.floor(+n || 1)));
    if (size > this.days.length) this.days = [...this.days, ...Array(size - this.days.length).fill(null)];
    else this.days = this.days.slice(0, size);
  }

  /** "work N days with the selected shift, then M days off" */
  preset(work: number, off: number): void {
    if (this.locked && work + off !== this.days.length) {
      this.error = 'shifts.rotation.cycleLocked';
      return;
    }
    const shift = this.brush ?? this.activeTemplates[0]?.id ?? null;
    this.days = [...Array(work).fill(shift), ...Array(off).fill(null)];
  }

  save(): void {
    this.error = '';
    if (!this.name.trim()) this.error = 'shifts.rotation.nameRequired';
    else if (!this.workingDays) this.error = 'shifts.rotation.needWorkDay';
    if (this.error || this.saving) return;
    const body = {
      id: this.data.rotation?.id ?? null,
      name: this.name.trim(),
      description: this.description.trim() || null,
      cycleDays: this.days.length,
      isActive: this.isActive,
      days: this.days,
    };
    this.saving = true;
    this.http.POST(ShiftRotationController.saveRotation, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res)) this.ref.close(true);
    });
  }
}
