import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Subject, debounceTime, switchMap } from 'rxjs';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { EmployeeRecordsController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { saveBlob } from '../recruitment/shared/rec-files.component';

export type DocumentState = 'NoExpiry' | 'Valid' | 'ExpiringSoon' | 'Expired';
export type ContractKind = 'Unlimited' | 'Limited';
export type ContractStatus = 'Active' | 'Renewed' | 'Ended';
export type ProbationStatus = 'InProgress' | 'UnderReview' | 'Confirmed' | 'Terminated';
export type Recommendation = 'Confirm' | 'Extend' | 'Terminate';

export interface DocType { id: number; name: string; requiresExpiry: boolean; alertDaysBefore: number; isMandatory: boolean; isActive: boolean; }
export interface EmpDocument {
  id: number; userId: number; workerCode?: string; workerName?: string; departmentCode?: string;
  documentTypeId: number; documentTypeName?: string; number?: string; issueDate?: string; expiryDate?: string;
  issuePlace?: string; notes?: string; fileId?: number; fileName?: string; state: DocumentState; daysLeft?: number;
}
export interface Contract {
  id: number; userId: number; workerCode?: string; workerName?: string; departmentCode?: string;
  contractNumber: string; kind: ContractKind; startDate: string; endDate?: string; probationDays: number; jobTitle?: string;
  basicSalary?: number; housingAllowance?: number; transportAllowance?: number; otherAllowances?: number; totalSalary?: number;
  status: ContractStatus; isExpired: boolean; daysLeft?: number; renewedFromId?: number; notes?: string; fileId?: number; fileName?: string;
}
export interface Criterion { id: number; name: string; description?: string; weight: number; sortOrder: number; isActive: boolean; }
export interface Evaluation {
  id: number; evaluatorName?: string; recommendation: Recommendation; extendDays?: number; overallScore: number; comment?: string;
  status: string; createdAt: string; approvedOn?: string;
  scores: { criterionId: number; criterionName: string; weight: number; score: number; comment?: string }[];
}
export interface Probation {
  id: number; userId: number; workerCode?: string; workerName?: string; departmentCode?: string; managerName?: string;
  contractId?: number; startDate: string; endDate: string; originalEndDate: string; extensionDays: number; status: ProbationStatus;
  daysLeft: number; totalDays: number; decidedAt?: string; canEvaluate: boolean; lastScore?: number; evaluations: Evaluation[];
}
export interface Person { id: number; name: string; }

/** "2026-12-08T00:00:00" -> "2026-12-08" */
export const day = (iso?: string | null): string => (iso || '').substring(0, 10);

export const todayYmd = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const list = <T>(res: any): T[] => (res?.isSuccess && Array.isArray(res.data) ? res.data : []);

/** validation list in data -> shown as details */
export const withDetails = (res: any) => {
  if (res && !res.isSuccess && Array.isArray(res.data)) res.error = res.data;
  return res;
};

export function downloadRecordFile(http: HttpService, alert: AlertService, fileId: number, name: string): void {
  http.GETFile(EmployeeRecordsController.file(fileId)).subscribe({
    next: (b) => saveBlob(b, name),
    error: () => alert.error('records.fileNotAvailable'),
  });
}

/** Uploads the scanned copy of a document / contract. Resolves true when stored. */
export function uploadRecordFile(http: HttpService, alert: AlertService, url: string, id: number, file: File): Promise<boolean> {
  if (file.size > 5 * 1024 * 1024) {
    alert.error('records.fileTooLarge');
    return Promise.resolve(false);
  }
  const fd = new FormData();
  fd.append('id', String(id));
  fd.append('file', file, file.name);
  return new Promise((resolve) => http.POST(url, fd, [], true).subscribe((res) => resolve(alert.fromResponse(res))));
}

/** Search-as-you-type employee picker. */
@Component({
  selector: 'app-employee-picker',
  template: `
    <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
      <mat-label>{{ label | translate }}</mat-label>
      <input matInput [(ngModel)]="text" (ngModelChange)="typed($event)" [matAutocomplete]="auto" [disabled]="disabled" [required]="required" />
      <mat-icon matSuffix>person_search</mat-icon>
      <mat-autocomplete #auto="matAutocomplete" [displayWith]="show" (optionSelected)="pick($event.option.value)">
        <mat-option *ngFor="let p of results" [value]="p">{{ p.name }}</mat-option>
      </mat-autocomplete>
    </mat-form-field>
  `,
})
export class EmployeePickerComponent {
  @Input() label = 'records.employee';
  @Input() disabled = false;
  @Input() required = true;
  @Input() set name(v: string | undefined) { this.text = v ?? ''; }
  @Output() picked = new EventEmitter<Person | null>();
  text: any = '';
  results: Person[] = [];
  show = (v: any) => (typeof v === 'string' ? v : v?.name ?? '');
  search$ = new Subject<string>();

  constructor(private http: HttpService) {
    this.search$
      .pipe(debounceTime(250), switchMap((s) => this.http.GET(EmployeeController.getDropDownList, s?.trim() ? [{ key: '_serch', value: s.trim() }] : [])))
      .subscribe((res) => (this.results = list<Person>(res).slice(0, 20)));
  }

  typed(v: any): void {
    if (typeof v !== 'string') return; // an option was chosen (pick() handles it)
    this.search$.next(v);
    this.picked.emit(null);
  }

  pick(p: Person): void {
    this.picked.emit(p);
  }
}
