import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EmployeeRecordsController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { Contract, ContractKind, Person, day, todayYmd, uploadRecordFile, withDetails } from './records.utils';

export interface ContractDialogData {
  mode: 'add' | 'edit' | 'renew' | 'end';
  contract: Contract | null;
}

const addDaysYmd = (v: string, n: number) => {
  const [y, m, d] = v.split('-').map(Number);
  const x = new Date(y, m - 1, d + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

/** Add / edit / renew a contract, or end it. */
@Component({
  selector: 'app-contract-dialog',
  template: `
    <h2 mat-dialog-title>{{ ('records.contracts.' + data.mode + 'Title') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-employee-picker *ngIf="data.mode === 'add'" (picked)="person = $event"></app-employee-picker>
      <div class="worker m-b-12" *ngIf="data.contract">
        {{ data.contract.workerName }} <small class="muted-text">{{ data.contract.workerCode }} · {{ data.contract.contractNumber }}</small>
      </div>

      <ng-container *ngIf="data.mode === 'end'; else full">
        <div class="grid-2">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.lastDay' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="v.endDate" required />
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
          <mat-label>{{ 'records.notes' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.notes" maxlength="500" />
        </mat-form-field>
        <div class="ess-note m-b-12">{{ 'records.contracts.endNote' | translate }}</div>
      </ng-container>

      <ng-template #full>
        <div class="ess-note m-b-12" *ngIf="data.mode === 'renew'">{{ 'records.contracts.renewNote' | translate }}</div>
        <div class="grid-2">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.number' | translate }}</mat-label>
            <input matInput [(ngModel)]="v.contractNumber" maxlength="50" required />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.kind' | translate }}</mat-label>
            <mat-select [(ngModel)]="v.kind">
              <mat-option value="Limited">{{ 'records.kind.Limited' | translate }}</mat-option>
              <mat-option value="Unlimited">{{ 'records.kind.Unlimited' | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.start' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="v.startDate" required />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="v.kind === 'Limited'">
            <mat-label>{{ 'records.contracts.end' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="v.endDate" [min]="v.startDate" required />
            <mat-hint>
              <a href="javascript:void(0)" (click)="years(1)">+1 {{ 'records.contracts.year' | translate }}</a> ·
              <a href="javascript:void(0)" (click)="years(2)">+2</a>
            </mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="data.mode !== 'renew'">
            <mat-label>{{ 'records.contracts.probationDays' | translate }}</mat-label>
            <input matInput type="number" min="0" max="180" [(ngModel)]="v.probationDays" />
            <mat-hint>{{ 'records.contracts.probationHint' | translate }}</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.jobTitle' | translate }}</mat-label>
            <input matInput [(ngModel)]="v.jobTitle" maxlength="100" />
          </mat-form-field>
        </div>

        <div class="section-label">{{ 'records.contracts.salary' | translate }}</div>
        <div class="grid-4">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.basic' | translate }}</mat-label>
            <input matInput type="number" min="0" [(ngModel)]="v.basicSalary" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.housing' | translate }}</mat-label>
            <input matInput type="number" min="0" [(ngModel)]="v.housingAllowance" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.transport' | translate }}</mat-label>
            <input matInput type="number" min="0" [(ngModel)]="v.transportAllowance" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.contracts.other' | translate }}</mat-label>
            <input matInput type="number" min="0" [(ngModel)]="v.otherAllowances" />
          </mat-form-field>
        </div>
        <div class="total">{{ 'records.contracts.total' | translate }}: <strong dir="ltr">{{ total | number: '1.0-2' }}</strong></div>

        <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
          <mat-label>{{ 'records.notes' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.notes" maxlength="500" />
        </mat-form-field>
        <div class="file-box">
          <span class="muted-text">{{ 'records.contracts.signedCopy' | translate }}</span>
          <span *ngIf="data.mode === 'edit' && data.contract?.fileName && !file" class="file-name"><mat-icon>attach_file</mat-icon>{{ data.contract?.fileName }}</span>
          <span *ngIf="file" class="file-name"><mat-icon>upload_file</mat-icon>{{ file.name }}</span>
          <button mat-stroked-button type="button" (click)="input.click()">{{ 'records.chooseFile' | translate }}</button>
          <input #input type="file" hidden accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" (change)="file = input.files?.[0] || null" />
        </div>
      </ng-template>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button [color]="data.mode === 'end' ? 'warn' : 'primary'" type="button" (click)="save()" [disabled]="saving">
        {{ (data.mode === 'end' ? 'records.contracts.endAction' : data.mode === 'renew' ? 'records.contracts.renewAction' : 'actions.save') | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ContractDialogComponent {
  person: Person | null = null;
  file: File | null = null;
  saving = false;
  error = '';
  v: any;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<ContractDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ContractDialogData
  ) {
    const c = data.contract;
    const renewStart = c?.endDate ? addDaysYmd(day(c.endDate), 1) : todayYmd();
    this.v = {
      contractNumber: data.mode === 'edit' ? c!.contractNumber : '',
      kind: (c?.kind ?? 'Limited') as ContractKind,
      startDate: data.mode === 'edit' ? day(c!.startDate) : data.mode === 'renew' ? renewStart : todayYmd(),
      endDate: data.mode === 'edit' ? day(c!.endDate) : data.mode === 'end' ? todayYmd() : '',
      probationDays: data.mode === 'edit' ? c!.probationDays : 90,
      jobTitle: c?.jobTitle ?? '',
      basicSalary: c?.basicSalary ?? null,
      housingAllowance: c?.housingAllowance ?? null,
      transportAllowance: c?.transportAllowance ?? null,
      otherAllowances: c?.otherAllowances ?? null,
      notes: data.mode === 'edit' ? c!.notes ?? '' : '',
    };
  }

  get total(): number {
    return ['basicSalary', 'housingAllowance', 'transportAllowance', 'otherAllowances'].reduce((a, k) => a + (+this.v[k] || 0), 0);
  }

  years(n: number): void {
    if (!this.v.startDate) return;
    const [y, m, d] = this.v.startDate.split('-').map(Number);
    const x = new Date(y + n, m - 1, d - 1);
    this.v.endDate = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  }

  private num(x: any): number | null {
    return x === null || x === '' || x === undefined ? null : +x;
  }

  save(): void {
    this.error = '';
    if (this.saving) return;
    if (this.data.mode === 'end') {
      if (!this.v.endDate) { this.error = 'records.contracts.endRequired'; return; }
      this.send(EmployeeRecordsController.endContract, { contractId: this.data.contract!.id, endDate: this.v.endDate, notes: this.v.notes?.trim() || null });
      return;
    }
    const userId = this.data.contract?.userId ?? this.person?.id;
    if (!userId) this.error = 'records.pickEmployee';
    else if (!this.v.contractNumber?.trim()) this.error = 'records.contracts.numberRequired';
    else if (!this.v.startDate) this.error = 'records.contracts.startRequired';
    else if (this.v.kind === 'Limited' && !this.v.endDate) this.error = 'records.contracts.endRequired';
    else if (this.v.kind === 'Limited' && this.v.endDate <= this.v.startDate) this.error = 'records.contracts.endAfterStart';
    if (this.error) return;

    const money = {
      basicSalary: this.num(this.v.basicSalary),
      housingAllowance: this.num(this.v.housingAllowance),
      transportAllowance: this.num(this.v.transportAllowance),
      otherAllowances: this.num(this.v.otherAllowances),
    };
    const common = {
      contractNumber: this.v.contractNumber.trim(),
      kind: this.v.kind,
      startDate: this.v.startDate,
      endDate: this.v.kind === 'Limited' ? this.v.endDate : null,
      jobTitle: this.v.jobTitle?.trim() || null,
      notes: this.v.notes?.trim() || null,
      ...money,
    };
    if (this.data.mode === 'renew') this.send(EmployeeRecordsController.renewContract, { contractId: this.data.contract!.id, ...common });
    else this.send(EmployeeRecordsController.saveContract, { id: this.data.contract?.id ?? null, userId, probationDays: +this.v.probationDays || 0, ...common });
  }

  private send(url: string, body: any): void {
    this.saving = true;
    this.http.POST(url, body).subscribe(async (res) => {
      if (!this.alert.fromResponse(withDetails(res))) {
        this.saving = false;
        return;
      }
      const id = this.data.mode === 'edit' ? this.data.contract!.id : res.data;
      if (this.file && typeof id === 'number') await uploadRecordFile(this.http, this.alert, EmployeeRecordsController.uploadContractFile, id, this.file);
      this.saving = false;
      this.ref.close(true);
    });
  }
}
