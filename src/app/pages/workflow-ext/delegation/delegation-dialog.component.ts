import { DatePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, debounceTime, distinctUntilChanged, filter, map, switchMap } from 'rxjs';
import { WorkflowDelegationController } from 'src/base/APIs/WorkflowDelegationController';
import { WorkflowTypeController } from 'src/base/APIs/WorkflowTypeController';
import { HttpService } from 'src/base/services/http.service';
import { TargetEntity, UserLookup, targetEntityKey } from '../workflow-ext.models';

const isUser = (c: AbstractControl): ValidationErrors | null => (c.value && typeof c.value === 'object' ? null : { required: true });
const endAfterStart = (g: AbstractControl): ValidationErrors | null => {
  const s = g.get('fromDate')?.value, e = g.get('toDate')?.value;
  return s && e && new Date(e) < new Date(s) ? { endBeforeStart: true } : null;
};

@Component({
  selector: 'app-delegation-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'workflow.delegation.newDelegation' | translate }}</h2>
    <mat-dialog-content [formGroup]="form">
      <div class="ess-form-grid">
        <mat-form-field appearance="outline" class="ess-span-all" *ngIf="data.admin">
          <mat-label>{{ 'workflow.delegation.delegatorHint' | translate }}</mat-label>
          <mat-icon matPrefix>person</mat-icon>
          <input matInput formControlName="delegator" [matAutocomplete]="a1" [placeholder]="'shared.typeToSearch' | translate" />
          <mat-autocomplete #a1="matAutocomplete" [displayWith]="display">
            <mat-option *ngFor="let u of delegators$ | async" [value]="u">{{ u.name }} <span class="text-muted f-s-12">· {{ u.jobName }}</span></mat-option>
          </mat-autocomplete>
          <mat-error>{{ 'errorMsg.selectFromList' | translate }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'workflow.delegation.delegateTo' | translate }}</mat-label>
          <mat-icon matPrefix>person_add</mat-icon>
          <input matInput formControlName="delegate" [matAutocomplete]="a2" [placeholder]="'shared.typeToSearch' | translate" />
          <mat-autocomplete #a2="matAutocomplete" [displayWith]="display">
            <mat-option *ngFor="let u of delegates$ | async" [value]="u">{{ u.name }} <span class="text-muted f-s-12">· {{ u.jobName }}</span></mat-option>
          </mat-autocomplete>
          <mat-error>{{ 'errorMsg.selectFromList' | translate }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'shared.from' | translate }}</mat-label>
          <input matInput [matDatepicker]="p1" formControlName="fromDate" required />
          <mat-datepicker-toggle matSuffix [for]="p1"></mat-datepicker-toggle>
          <mat-datepicker #p1></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'workflow.delegation.toInclusive' | translate }}</mat-label>
          <input matInput [matDatepicker]="p2" formControlName="toDate" required />
          <mat-datepicker-toggle matSuffix [for]="p2"></mat-datepicker-toggle>
          <mat-datepicker #p2></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'workflow.delegation.requests' | translate }}</mat-label>
          <mat-select formControlName="targetEntity">
            <mat-option value="">{{ 'workflow.delegation.allRequests' | translate }}</mat-option>
            <mat-option *ngFor="let t of targets" [value]="t.name">{{ targetEntityKey(t.name) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'workflow.delegation.reason' | translate }}</mat-label>
          <input matInput formControlName="reason" maxlength="500" [placeholder]="'workflow.delegation.reasonPlaceholder' | translate" />
        </mat-form-field>
        <mat-slide-toggle formControlName="includeRoleTasks" color="primary" class="ess-span-all">
          {{ 'workflow.delegation.includeRoleTasks' | translate }}
        </mat-slide-toggle>
      </div>
      <div class="ess-note error m-t-12" *ngIf="form.errors?.['endBeforeStart']">{{ 'evaluation.cycles.endBeforeStart' | translate }}</div>
      <div class="ess-note m-t-12"><mat-icon>info</mat-icon><span>{{ 'workflow.delegation.dialogHint' | translate }}</span></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class DelegationDialogComponent implements OnInit {
  targets: TargetEntity[] = [];
  targetEntityKey = targetEntityKey;
  form = this.fb.group(
    {
      delegator: new FormControl<UserLookup | string | null>(null, this.data.admin ? [isUser] : []),
      delegate: new FormControl<UserLookup | string | null>(null, [isUser]),
      fromDate: [new Date(), Validators.required],
      toDate: [new Date(Date.now() + 6 * 86400000), Validators.required],
      targetEntity: [''],
      reason: [''],
      includeRoleTasks: [false],
    },
    { validators: endAfterStart }
  );
  delegators$: Observable<UserLookup[]> = this.search(this.form.controls.delegator);
  delegates$: Observable<UserLookup[]> = this.search(this.form.controls.delegate);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { admin: boolean },
    private fb: FormBuilder,
    private http: HttpService,
    private datePipe: DatePipe,
    private ref: MatDialogRef<DelegationDialogComponent>
  ) {}

  ngOnInit(): void {
    this.http.GET(WorkflowTypeController.getTargetEntities).subscribe((res) => {
      if (res.isSuccess) this.targets = res.data ?? [];
    });
  }

  display = (u: UserLookup | string | null): string => (typeof u === 'string' ? u : u?.name ?? '');

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    this.ref.close({
      delegatorUserId: this.data.admin ? (v.delegator as UserLookup)?.id : null,
      delegateUserId: (v.delegate as UserLookup).id,
      fromDate: this.datePipe.transform(v.fromDate, 'yyyy-MM-dd'),
      toDate: this.datePipe.transform(v.toDate, 'yyyy-MM-dd'),
      targetEntity: v.targetEntity || null,
      includeRoleTasks: v.includeRoleTasks,
      reason: v.reason,
    });
  }

  private search(ctrl: FormControl<UserLookup | string | null>): Observable<UserLookup[]> {
    return ctrl.valueChanges.pipe(
      debounceTime(300),
      filter((v): v is string => typeof v === 'string' && v.trim().length >= 2),
      distinctUntilChanged(),
      switchMap((v) => this.http.GET(WorkflowDelegationController.searchUsers, [{ key: 'search', value: v.trim() }])),
      map((res) => (res.isSuccess ? (res.data as UserLookup[]) : []))
    );
  }
}
