import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { EmployeeRecordsController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { saveBlob } from '../recruitment/shared/rec-files.component';

interface ImportRow { row: number; employeeCode?: string; contractNumber?: string; errors: string[]; }
interface ImportResult { total: number; valid: number; created: number; applied: boolean; rows: ImportRow[]; }

/**
 * Contracts from Excel: download the template (one row per contract, one column per salary code), check the
 * file (nothing saved), then import. All rows are saved, or none when a row has an error.
 */
@Component({
  selector: 'app-contract-import-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'records.import.title' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <ol class="imp-steps">
        <li>
          {{ 'records.import.step1' | translate }}
          <button mat-stroked-button type="button" (click)="template()" [disabled]="busy" class="m-s-8">
            <mat-icon>download</mat-icon>{{ 'records.import.template' | translate }}
          </button>
        </li>
        <li>{{ 'records.import.step2' | translate }}</li>
        <li>{{ 'records.import.step3' | translate }}</li>
      </ol>

      <div class="file-box">
        <span *ngIf="file" class="file-name"><mat-icon>upload_file</mat-icon>{{ file.name }}</span>
        <span *ngIf="!file" class="muted-text">{{ 'records.import.noFile' | translate }}</span>
        <button mat-stroked-button type="button" (click)="input.click()" [disabled]="busy">{{ 'records.chooseFile' | translate }}</button>
        <input #input type="file" hidden accept=".xlsx" (change)="pick(input.files?.[0] || null); input.value = ''" />
      </div>
      <mat-progress-bar mode="indeterminate" *ngIf="busy" class="m-t-12"></mat-progress-bar>

      <ng-container *ngIf="result">
        <div class="imp-summary m-t-12" [class.ok]="!errorRows.length" [class.bad]="errorRows.length">
          <mat-icon>{{ errorRows.length ? 'error_outline' : 'check_circle' }}</mat-icon>
          <span *ngIf="result.applied">{{ 'records.import.done' | translate: { n: result.created } }}</span>
          <span *ngIf="!result.applied && !errorRows.length">{{ 'records.import.allValid' | translate: { n: result.total } }}</span>
          <span *ngIf="errorRows.length">{{ 'records.import.someErrors' | translate: { bad: errorRows.length, n: result.total } }}</span>
        </div>
        <table class="imp-table m-t-12" *ngIf="errorRows.length">
          <thead>
            <tr>
              <th>{{ 'records.import.row' | translate }}</th>
              <th>{{ 'records.employee' | translate }}</th>
              <th>{{ 'records.contracts.number' | translate }}</th>
              <th>{{ 'records.import.errors' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of errorRows">
              <td dir="ltr">{{ r.row }}</td>
              <td dir="ltr">{{ r.employeeCode }}</td>
              <td dir="ltr">{{ r.contractNumber }}</td>
              <td><div *ngFor="let e of r.errors" dir="ltr" class="err">{{ e }}</div></td>
            </tr>
          </tbody>
        </table>
      </ng-container>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">{{ (result?.applied ? 'actions.close' : 'actions.cancel') | translate }}</button>
      <button mat-stroked-button type="button" (click)="send(false)" [disabled]="!file || busy || result?.applied">
        {{ 'records.import.check' | translate }}
      </button>
      <button mat-flat-button color="primary" type="button" (click)="send(true)" [disabled]="!canImport">
        {{ 'records.import.import' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .imp-steps { margin: 0 0 12px; padding-inline-start: 20px; line-height: 2.2; }
      .m-s-8 { margin-inline-start: 8px; }
      .imp-summary { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 8px; font-weight: 600; }
      .imp-summary.ok { background: color-mix(in srgb, var(--brand-primary) 10%, transparent); color: var(--brand-primary); }
      .imp-summary.bad { background: color-mix(in srgb, #e53935 10%, transparent); color: #c62828; }
      .imp-table { width: 100%; border-collapse: collapse; font-size: 13px; }
      .imp-table th { text-align: start; font-weight: 600; color: var(--brand-text-muted); padding: 6px; border-bottom: 1px solid var(--brand-border); }
      .imp-table td { padding: 6px; border-bottom: 1px solid var(--brand-border); vertical-align: top; }
      .imp-table .err { color: #c62828; text-align: start; }
    `,
  ],
  styleUrls: ['./records.scss'],
})
export class ContractImportDialogComponent {
  file: File | null = null;
  busy = false;
  result: ImportResult | null = null;
  /** The last check of this file passed. */
  private checked = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ContractImportDialogComponent>) {}

  get errorRows(): ImportRow[] {
    return (this.result?.rows ?? []).filter((r) => r.errors?.length);
  }

  get canImport(): boolean {
    return !!this.file && !this.busy && this.checked && !this.result?.applied;
  }

  template(): void {
    this.busy = true;
    this.http.GETFile(EmployeeRecordsController.contractsTemplate).subscribe({
      next: (b) => { this.busy = false; saveBlob(b, 'contracts-import.xlsx'); },
      error: () => { this.busy = false; this.alert.error('records.fileNotAvailable'); },
    });
  }

  pick(f: File | null): void {
    if (f && f.size > 5 * 1024 * 1024) { this.alert.error('records.fileTooLarge'); return; }
    this.file = f;
    this.result = null;
    this.checked = false;
  }

  send(apply: boolean): void {
    if (!this.file || this.busy) return;
    const fd = new FormData();
    fd.append('file', this.file, this.file.name);
    fd.append('apply', String(apply));
    this.busy = true;
    this.http.POST(EmployeeRecordsController.importContracts, fd, [], true).subscribe((res: any) => {
      this.busy = false;
      const data = res?.data as ImportResult | undefined;
      if (!data || !Array.isArray(data.rows)) {
        this.alert.fromResponse(res);
        return;
      }
      this.result = data;
      this.checked = !this.errorRows.length;
      if (data.applied) this.alert.success('records.import.done', { n: data.created });
    });
  }

  close(): void {
    this.ref.close(!!this.result?.applied);
  }
}
