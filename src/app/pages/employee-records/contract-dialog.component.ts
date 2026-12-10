import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EmployeeRecordsController, SalaryCodeController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { Contract, ContractKind, Person, SalaryCode, day, todayYmd, uploadRecordFile, withDetails } from './records.utils';

interface SalaryLineEdit {
  salaryCodeId: number | null;
  amount: number | null;
}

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

        <!-- salary details: one line per salary code; the basic salary is required when there are lines -->
        <div class="section-label">{{ 'records.contracts.salary' | translate }}</div>
        <div class="ess-note m-b-12" *ngIf="codesLoaded && !codes.length">{{ 'records.salary.noCodes' | translate }}</div>
        <table class="sal-table" *ngIf="lines.length">
          <thead>
            <tr>
              <th>{{ 'records.salary.code' | translate }}</th>
              <th class="num">{{ 'records.salary.amount' | translate }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let l of lines; let i = index" [class.basic]="isBasic(l.salaryCodeId)">
              <td>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                  <mat-select [(ngModel)]="l.salaryCodeId" [placeholder]="'records.salary.pickCode' | translate">
                    <mat-select-trigger>
                      <span dir="ltr" class="code">{{ codeOf(l.salaryCodeId)?.code }}</span> {{ codeOf(l.salaryCodeId)?.name }}
                    </mat-select-trigger>
                    <mat-option *ngFor="let c of optionsFor(l)" [value]="c.id" [disabled]="usedElsewhere(c.id, l)">
                      <span dir="ltr" class="code">{{ c.code }}</span> {{ c.name }}
                      <span class="basic-tag" *ngIf="c.isBasic">{{ 'records.salary.basic' | translate }}</span>
                    </mat-option>
                  </mat-select>
                </mat-form-field>
              </td>
              <td class="num">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                  <input matInput type="number" min="0" step="0.01" [(ngModel)]="l.amount" dir="ltr" />
                </mat-form-field>
              </td>
              <td class="act">
                <span class="basic-tag" *ngIf="isBasic(l.salaryCodeId)">{{ 'records.salary.basic' | translate }}</span>
                <button mat-icon-button type="button" (click)="removeLine(i)" [attr.aria-label]="'actions.delete' | translate">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td>{{ 'records.salary.basicTotal' | translate }}</td>
              <td class="num" dir="ltr">{{ basicTotal | number: '1.0-2' }}</td>
              <td></td>
            </tr>
            <tr>
              <td>{{ 'records.salary.allowancesTotal' | translate }}</td>
              <td class="num" dir="ltr">{{ total - basicTotal | number: '1.0-2' }}</td>
              <td></td>
            </tr>
            <tr class="grand">
              <td>{{ 'records.contracts.total' | translate }}</td>
              <td class="num" dir="ltr">{{ total | number: '1.0-2' }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        <div class="m-b-12">
          <button mat-stroked-button type="button" (click)="addLine()" [disabled]="!canAddLine">
            <mat-icon>add</mat-icon>{{ (lines.length ? 'records.salary.addAllowance' : 'records.salary.addSalary') | translate }}
          </button>
        </div>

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
  codes: SalaryCode[] = [];
  codesLoaded = false;
  lines: SalaryLineEdit[] = [];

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
      notes: data.mode === 'edit' ? c!.notes ?? '' : '',
    };
    this.lines = (c?.salaryLines ?? []).map((l) => ({ salaryCodeId: l.salaryCodeId, amount: l.amount }));
    if (data.mode !== 'end') this.loadCodes();
  }

  // ------------------------------------------------------------------ salary lines
  private loadCodes(): void {
    this.http.GET(SalaryCodeController.getall).subscribe((r) => {
      this.codesLoaded = true;
      this.codes = r?.isSuccess && Array.isArray(r.data) ? r.data : [];
      // a new contract starts with the basic salary line
      const basic = this.codes.find((x) => x.isBasic && x.isActive);
      if (this.data.mode === 'add' && !this.lines.length && basic) this.lines.push({ salaryCodeId: basic.id, amount: null });
    });
  }

  /** Active codes, plus the code already on this line (it may have been deactivated since). */
  optionsFor(l: SalaryLineEdit): SalaryCode[] {
    return this.codes.filter((c) => c.isActive || c.id === l.salaryCodeId);
  }

  usedElsewhere(codeId: number, l: SalaryLineEdit): boolean {
    return this.lines.some((x) => x !== l && x.salaryCodeId === codeId);
  }

  codeOf(codeId: number | null): SalaryCode | undefined {
    return this.codes.find((c) => c.id === codeId);
  }

  isBasic(codeId: number | null): boolean {
    return !!this.codes.find((c) => c.id === codeId)?.isBasic;
  }

  get canAddLine(): boolean {
    return this.codes.some((c) => c.isActive && !this.lines.some((l) => l.salaryCodeId === c.id));
  }

  addLine(): void {
    // basic salary first, then the next unused code
    const unused = this.codes.filter((c) => c.isActive && !this.lines.some((l) => l.salaryCodeId === c.id));
    const next = unused.find((c) => c.isBasic) ?? unused[0];
    this.lines.push({ salaryCodeId: next?.id ?? null, amount: null });
  }

  removeLine(i: number): void {
    this.lines.splice(i, 1);
  }

  get basicTotal(): number {
    return this.lines.filter((l) => this.isBasic(l.salaryCodeId)).reduce((a, l) => a + (+l.amount! || 0), 0);
  }

  get total(): number {
    return this.lines.reduce((a, l) => a + (+l.amount! || 0), 0);
  }

  private salaryError(): string {
    if (!this.lines.length) return '';
    if (this.lines.some((l) => !l.salaryCodeId)) return 'records.salary.codeRequired';
    if (this.lines.some((l) => !(+l.amount! > 0))) return 'records.salary.amountRequired';
    if (!this.lines.some((l) => this.isBasic(l.salaryCodeId))) return 'records.salary.basicRequired';
    return '';
  }

  years(n: number): void {
    if (!this.v.startDate) return;
    const [y, m, d] = this.v.startDate.split('-').map(Number);
    const x = new Date(y + n, m - 1, d - 1);
    this.v.endDate = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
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
    else this.error = this.salaryError();
    if (this.error) return;

    const money = {
      salaryLines: this.lines.map((l) => ({ salaryCodeId: l.salaryCodeId, amount: +l.amount! })),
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
