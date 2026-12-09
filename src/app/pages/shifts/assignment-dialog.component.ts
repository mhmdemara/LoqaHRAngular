import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject, debounceTime, switchMap } from 'rxjs';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { ShiftRotationController } from 'src/base/APIs/ShiftRotationController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { ShiftAssignment, ShiftRotation, ShiftTemplate, day, textOn, ymd, addDays } from './shifts.models';

export interface AssignmentDialogData {
  assignment: ShiftAssignment | null;
  rotations: ShiftRotation[];
  templates: ShiftTemplate[];
}

interface Person { id: number; name: string; }

/** Put employees on a rotation from a date (and which day of the cycle that date is). */
@Component({
  selector: 'app-assignment-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.assignment ? 'shifts.assign.edit' : 'shifts.assign.add') | translate }}</h2>
    <mat-dialog-content class="shift-form">
      <ng-container *ngIf="!data.assignment; else oneEmployee">
        <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.assign.employees' | translate }}</mat-label>
          <input matInput [(ngModel)]="search" (ngModelChange)="search$.next($event)" [matAutocomplete]="auto" />
          <mat-icon matSuffix>search</mat-icon>
          <mat-autocomplete #auto="matAutocomplete" (optionSelected)="pick($event.option.value); search = ''">
            <mat-option *ngFor="let p of results" [value]="p">{{ p.name }}</mat-option>
          </mat-autocomplete>
        </mat-form-field>
        <div class="picked">
          <span class="ess-chip" *ngFor="let p of people">
            {{ p.name }}
            <mat-icon class="x" (click)="remove(p)">close</mat-icon>
          </span>
          <span class="muted-text" *ngIf="!people.length">{{ 'shifts.assign.noneSelected' | translate }}</span>
        </div>
      </ng-container>
      <ng-template #oneEmployee>
        <div class="worker m-b-12">{{ data.assignment?.workerName }} <small class="muted-text">{{ data.assignment?.workerCode }}</small></div>
      </ng-template>

      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.assign.rotation' | translate }}</mat-label>
          <mat-select [(ngModel)]="rotationId" required>
            <mat-option *ngFor="let r of activeRotations" [value]="r.id">{{ r.name }} ({{ r.cycleDays }})</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.assign.startDay' | translate }}</mat-label>
          <mat-select [(ngModel)]="startDay">
            <mat-option *ngFor="let d of cycleDays" [value]="d">{{ 'shifts.assign.dayN' | translate: { n: d } }} · {{ dayLabel(d) }}</mat-option>
          </mat-select>
          <mat-hint>{{ 'shifts.assign.startDayHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.assign.from' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="startDate" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'shifts.assign.to' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="endDate" [min]="startDate" />
          <mat-hint>{{ 'shifts.assign.toHint' | translate }}</mat-hint>
        </mat-form-field>
      </div>

      <div *ngIf="rotation" class="preview">
        <div class="muted-text m-b-4">{{ 'shifts.assign.preview' | translate }}</div>
        <div class="preview-days">
          <div class="pd" *ngFor="let p of preview" [style.background]="p.color" [style.color]="textOn(p.color)">
            <span class="d">{{ p.date | date: 'EEE dd/MM' }}</span>
            <span class="c">{{ p.text }}</span>
          </div>
        </div>
      </div>
      <div class="ess-note m-t-12" *ngIf="data.assignment">{{ 'shifts.assign.editNote' | translate }}</div>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./shifts.scss'],
})
export class AssignmentDialogComponent {
  search = '';
  search$ = new Subject<string>();
  results: Person[] = [];
  people: Person[] = [];
  rotationId: number | null = this.data.assignment?.rotationId ?? null;
  startDay = this.data.assignment?.startDay ?? 1;
  startDate = this.data.assignment ? day(this.data.assignment.startDate) : ymd(new Date());
  endDate = this.data.assignment?.endDate ? day(this.data.assignment.endDate) : '';
  saving = false;
  error = '';
  textOn = textOn;
  readonly activeRotations = this.data.rotations.filter((r) => r.isActive || r.id === this.data.assignment?.rotationId);

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<AssignmentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: AssignmentDialogData
  ) {
    this.search$
      .pipe(debounceTime(250), switchMap((s) => this.http.GET(EmployeeController.getDropDownList, s?.trim() ? [{ key: '_serch', value: s.trim() }] : [])))
      .subscribe((res) => (this.results = (Array.isArray(res.data) ? res.data : []).filter((p: Person) => !this.people.some((x) => x.id === p.id)).slice(0, 20)));
  }

  get rotation(): ShiftRotation | undefined {
    return this.data.rotations.find((r) => r.id === this.rotationId);
  }

  get cycleDays(): number[] {
    return Array.from({ length: this.rotation?.cycleDays ?? 1 }, (_, i) => i + 1);
  }

  private template(id: number | null | undefined): ShiftTemplate | undefined {
    return id == null ? undefined : this.data.templates.find((t) => t.id === id);
  }

  dayLabel(n: number): string {
    const t = this.template(this.rotation?.days[n - 1]);
    return t ? t.code || t.name : '—';
  }

  /** the first 14 days from the start date */
  get preview(): { date: string; text: string; color?: string }[] {
    const r = this.rotation;
    if (!r || !this.startDate) return [];
    return Array.from({ length: 14 }, (_, i) => {
      const t = this.template(r.days[(this.startDay - 1 + i) % r.cycleDays]);
      return { date: addDays(this.startDate, i), text: t ? `${t.code || t.name}` : '—', color: t?.color };
    });
  }

  pick(p: Person): void {
    if (!this.people.some((x) => x.id === p.id)) this.people.push(p);
    this.results = [];
  }

  remove(p: Person): void {
    this.people = this.people.filter((x) => x.id !== p.id);
  }

  save(): void {
    this.error = '';
    const userIds = this.data.assignment ? [this.data.assignment.userId] : this.people.map((p) => p.id);
    if (!userIds.length) this.error = 'shifts.assign.noneSelected';
    else if (!this.rotationId) this.error = 'shifts.assign.rotationRequired';
    else if (!this.startDate) this.error = 'shifts.assign.fromRequired';
    else if (this.endDate && this.endDate < this.startDate) this.error = 'shifts.assign.endBeforeStart';
    if (this.error || this.saving) return;
    const body = {
      id: this.data.assignment?.id ?? null,
      userIds,
      rotationId: this.rotationId,
      startDate: this.startDate,
      endDate: this.endDate || null,
      startDay: this.startDay,
    };
    this.saving = true;
    this.http.POST(ShiftRotationController.saveAssignment, body).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess && Array.isArray(res.data)) (res as any).error = res.data;
      if (this.alert.fromResponse(res)) this.ref.close(true);
    });
  }
}
