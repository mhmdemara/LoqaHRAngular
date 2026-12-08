import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EmployeeRecordsController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { DocType, EmpDocument, Person, day, uploadRecordFile, withDetails } from './records.utils';

export interface DocumentDialogData { doc: EmpDocument | null; types: DocType[]; }

/** Add / edit an employee document and attach its scanned copy. */
@Component({
  selector: 'app-document-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.doc ? 'records.docs.edit' : 'records.docs.add') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-employee-picker *ngIf="!data.doc" (picked)="person = $event"></app-employee-picker>
      <div class="worker m-b-12" *ngIf="data.doc">{{ data.doc.workerName }} <small class="muted-text">{{ data.doc.workerCode }}</small></div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.docs.type' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.documentTypeId" required>
            <mat-option *ngFor="let t of types" [value]="t.id">{{ t.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.docs.number' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.number" maxlength="50" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.docs.issueDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.issueDate" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.docs.expiryDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.expiryDate" [required]="!!type?.requiresExpiry" />
          <mat-hint *ngIf="type?.requiresExpiry">{{ 'records.docs.expiryRequired' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.docs.issuePlace' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.issuePlace" maxlength="100" />
        </mat-form-field>
        <div class="file-box">
          <span class="muted-text">{{ 'records.file' | translate }}</span>
          <span *ngIf="data.doc?.fileName && !file" class="file-name"><mat-icon>attach_file</mat-icon>{{ data.doc?.fileName }}</span>
          <span *ngIf="file" class="file-name"><mat-icon>upload_file</mat-icon>{{ file.name }}</span>
          <button mat-stroked-button type="button" (click)="input.click()">{{ (data.doc?.fileName || file ? 'records.replaceFile' : 'records.chooseFile') | translate }}</button>
          <input #input type="file" hidden accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" (change)="file = input.files?.[0] || null" />
        </div>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'records.notes' | translate }}</mat-label>
        <input matInput [(ngModel)]="v.notes" maxlength="300" />
      </mat-form-field>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class DocumentDialogComponent {
  person: Person | null = null;
  file: File | null = null;
  saving = false;
  error = '';
  readonly types = this.data.types.filter((t) => t.isActive || t.id === this.data.doc?.documentTypeId);
  v = {
    documentTypeId: this.data.doc?.documentTypeId ?? (null as number | null),
    number: this.data.doc?.number ?? '',
    issueDate: day(this.data.doc?.issueDate),
    expiryDate: day(this.data.doc?.expiryDate),
    issuePlace: this.data.doc?.issuePlace ?? '',
    notes: this.data.doc?.notes ?? '',
  };

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<DocumentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DocumentDialogData
  ) {}

  get type(): DocType | undefined {
    return this.data.types.find((t) => t.id === this.v.documentTypeId);
  }

  save(): void {
    this.error = '';
    const userId = this.data.doc?.userId ?? this.person?.id;
    if (!userId) this.error = 'records.pickEmployee';
    else if (!this.v.documentTypeId) this.error = 'records.docs.typeRequired';
    else if (this.type?.requiresExpiry && !this.v.expiryDate) this.error = 'records.docs.expiryRequired';
    else if (this.v.issueDate && this.v.expiryDate && this.v.expiryDate <= this.v.issueDate) this.error = 'records.docs.expiryAfterIssue';
    if (this.error || this.saving) return;
    const body = {
      id: this.data.doc?.id ?? null,
      userId,
      documentTypeId: this.v.documentTypeId,
      number: this.v.number.trim() || null,
      issueDate: this.v.issueDate || null,
      expiryDate: this.v.expiryDate || null,
      issuePlace: this.v.issuePlace.trim() || null,
      notes: this.v.notes.trim() || null,
    };
    this.saving = true;
    this.http.POST(EmployeeRecordsController.saveDocument, body).subscribe(async (res) => {
      if (!this.alert.fromResponse(withDetails(res))) {
        this.saving = false;
        return;
      }
      if (this.file) await uploadRecordFile(this.http, this.alert, EmployeeRecordsController.uploadDocumentFile, res.data ?? this.data.doc!.id, this.file);
      this.saving = false;
      this.ref.close(true);
    });
  }
}
