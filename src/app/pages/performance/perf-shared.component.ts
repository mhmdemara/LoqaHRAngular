import { Component, EventEmitter, Inject, Input, OnInit, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject, debounceTime, switchMap } from 'rxjs';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { HttpService } from 'src/base/services/http.service';
import { PerfPerson, listOf, tone } from './performance.models';

/** Colored status chip: text = "perf.status.<s>". */
@Component({
  selector: 'app-perf-status',
  template: `<span class="pst" [ngClass]="cls">{{ (prefix + '.' + s) | translate }}</span>`,
  styleUrls: ['./performance.scss'],
})
export class PerfStatusComponent {
  @Input() s: string | null | undefined = '';
  /** translation prefix of the status names */
  @Input() prefix = 'perf.status';
  get cls(): string {
    return tone(this.s);
  }
}

/** Progress bar with its percentage. */
@Component({
  selector: 'app-perf-meter',
  template: `
    <div class="meter">
      <mat-progress-bar mode="determinate" [value]="value || 0" [color]="(value || 0) >= 100 ? 'accent' : 'primary'"></mat-progress-bar>
      <span class="pct" dir="ltr">{{ value || 0 | number: '1.0-0' }}%</span>
    </div>
  `,
  styleUrls: ['./performance.scss'],
})
export class PerfMeterComponent {
  @Input() value: number | null | undefined = 0;
}

/** Employee picker limited to the people the caller manages (HR: search everyone). */
@Component({
  selector: 'app-perf-person-picker',
  template: `
    <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
      <mat-label>{{ label | translate }}</mat-label>
      <input matInput [matAutocomplete]="auto" [(ngModel)]="text" (ngModelChange)="typed($event)" [disabled]="disabled" required />
      <mat-icon matSuffix>search</mat-icon>
      <mat-autocomplete #auto="matAutocomplete" (optionSelected)="pick($event.option.value)" [displayWith]="show">
        <mat-option *ngFor="let p of results" [value]="p">
          {{ p.name }} <small class="muted-text">{{ p.code }}<ng-container *ngIf="p.jobName"> · {{ p.jobName }}</ng-container></small>
        </mat-option>
        <mat-option *ngIf="loaded && !results.length" disabled>{{ 'perf.noPeople' | translate }}</mat-option>
      </mat-autocomplete>
    </mat-form-field>
  `,
  styleUrls: ['./performance.scss'],
})
export class PerfPersonPickerComponent implements OnInit {
  @Input() label = 'records.employee';
  @Input() disabled = false;
  @Output() picked = new EventEmitter<PerfPerson | null>();
  text: any = '';
  results: PerfPerson[] = [];
  loaded = false;
  private search$ = new Subject<string>();

  constructor(private http: HttpService) {}

  ngOnInit(): void {
    this.search$
      .pipe(debounceTime(250), switchMap((s) => this.http.GET(PerformanceController.people, s?.trim() ? [{ key: 'search', value: s.trim() }] : [])))
      .subscribe((res) => {
        this.loaded = true;
        this.results = listOf<PerfPerson>(res);
      });
    this.search$.next('');
  }

  show = (p: PerfPerson | string | null): string => (typeof p === 'string' ? p : p?.name ?? '');

  typed(v: any): void {
    if (typeof v !== 'string') return;
    this.search$.next(v);
    this.picked.emit(null);
  }

  pick(p: PerfPerson): void {
    this.picked.emit(p);
  }
}

export interface NoteDialogData {
  title: string;
  label: string;
  hint?: string;
  value?: string;
  required?: boolean;
  confirm?: string;
  danger?: boolean;
}

/** One text box (return note, mid-cycle review, acknowledgement comment…). Closes with the text, or undefined. */
@Component({
  selector: 'app-perf-note-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.title | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="ess-note m-b-12" *ngIf="data.hint">{{ data.hint | translate }}</div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ data.label | translate }}</mat-label>
        <textarea matInput rows="5" [(ngModel)]="text" maxlength="2000" [required]="!!data.required"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button [color]="data.danger ? 'warn' : 'primary'" type="button" [disabled]="data.required && !text.trim()" (click)="ref.close(text.trim())">
        {{ (data.confirm || 'actions.save') | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class PerfNoteDialogComponent {
  text = '';
  constructor(public ref: MatDialogRef<PerfNoteDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: NoteDialogData) {
    this.text = data.value ?? '';
  }
}
