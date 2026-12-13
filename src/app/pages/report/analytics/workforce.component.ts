import { Component, OnInit } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { ReportsController } from 'src/base/APIs/ReportsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { NATIONALITIES, WorkforceRow, countryName, saveBlob } from './reports.models';

interface EditRow extends WorkforceRow {
  origNat: string | null;
  origDisabled: boolean;
}

/**
 * /reports/workforce — the data the Nitaqat report needs: nationality and disability per employee.
 * Edit in the table (only changed rows are saved) or import an Excel file (employee code, nationality, disabled).
 */
@Component({
  selector: 'app-rep-workforce',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="notice info"><mat-icon>info</mat-icon><div>{{ 'rep.workforceHint' | translate }}</div></div>
        <div class="rep-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'rep.searchEmployee' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
          <mat-checkbox [(ngModel)]="missingOnly">{{ 'rep.missingOnly' | translate }}</mat-checkbox>
          <span class="muted-text small">{{ 'rep.missingCount' | translate: { n: missing } }}</span>
          <span class="spacer"></span>
          <button mat-stroked-button (click)="template()"><mat-icon>download</mat-icon>{{ 'rep.template' | translate }}</button>
          <button mat-stroked-button (click)="file.click()"><mat-icon>upload_file</mat-icon>{{ 'rep.importExcel' | translate }}</button>
          <input #file type="file" hidden accept=".xlsx" (change)="importFile($event)" />
          <button mat-flat-button color="primary" [disabled]="!dirtyCount || saving" (click)="save()">
            <mat-icon>save</mat-icon>{{ 'rep.saveChanges' | translate: { n: dirtyCount } }}
          </button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading || saving"></mat-progress-bar>
        <datalist id="nat-codes">
          <option *ngFor="let c of codes" [value]="c">{{ nat(c) }}</option>
        </datalist>
        <div class="table-wrap tall" *ngIf="shown.length; else none">
          <table class="rep-table">
            <thead>
              <tr>
                <th>{{ 'rep.code' | translate }}</th><th>{{ 'rep.name' | translate }}</th><th>{{ 'rep.department' | translate }}</th>
                <th>{{ 'rep.nationality' | translate }}</th><th></th><th>{{ 'rep.disabled' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of shown; trackBy: track" [class.dirty]="isDirty(r)">
                <td>{{ r.code }}</td><td>{{ r.name }}</td><td>{{ r.department || '—' }}</td>
                <td>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="nat-field">
                    <input matInput [(ngModel)]="r.nationality" list="nat-codes" [placeholder]="'rep.natPlaceholder' | translate" dir="ltr" maxlength="60" />
                  </mat-form-field>
                </td>
                <td class="small muted-text">{{ nat(r.nationality) }}</td>
                <td><mat-checkbox [(ngModel)]="r.isDisabled"></mat-checkbox></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'rep.noEmployees' | translate }}</div></ng-template>
        <div class="muted-text small" *ngIf="shown.length < filtered.length" style="margin-top: 8px">
          {{ 'rep.showingFirst' | translate: { n: shown.length, total: filtered.length } }}
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepWorkforceComponent implements OnInit {
  rows: EditRow[] = [];
  loading = false;
  saving = false;
  search = '';
  missingOnly = false;
  codes = NATIONALITIES;

  constructor(private http: HttpService, private alert: AlertService, private tr: TranslateService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(ReportsController.workforce).subscribe((res) => {
      this.loading = false;
      if (!res?.isSuccess) return;
      this.rows = (res.data as WorkforceRow[]).map((r) => ({ ...r, origNat: r.nationality ?? null, origDisabled: r.isDisabled }));
    });
  }

  nat(code?: string | null): string {
    return countryName(code?.trim(), this.tr.currentLang || 'ar');
  }

  track = (_: number, r: EditRow) => r.userId;

  isDirty(r: EditRow): boolean {
    return (r.nationality?.trim() || null) !== r.origNat || r.isDisabled !== r.origDisabled;
  }

  get dirtyCount(): number {
    return this.rows.filter((r) => this.isDirty(r)).length;
  }

  get missing(): number {
    return this.rows.filter((r) => !r.origNat).length;
  }

  get filtered(): EditRow[] {
    const s = this.search.trim().toLowerCase();
    return this.rows.filter(
      (r) => (!this.missingOnly || !r.origNat || this.isDirty(r)) && (!s || r.name.toLowerCase().includes(s) || (r.code ?? '').toLowerCase().includes(s)),
    );
  }

  get shown(): EditRow[] {
    return this.filtered.slice(0, 300);
  }

  save(): void {
    const rows = this.rows
      .filter((r) => this.isDirty(r))
      .map((r) => ({ userId: r.userId, code: r.code, name: r.name, nationality: r.nationality?.trim() || null, isDisabled: r.isDisabled, isSaudi: false }));
    this.saving = true;
    this.http.POST(ReportsController.saveWorkforce, { rows }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.load();
    });
  }

  template(): void {
    this.http.GETFile(ReportsController.workforceTemplate).subscribe((b) => b && saveBlob(b, 'workforce-import.xlsx'));
  }

  async importFile(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    if (this.dirtyCount && !(await this.alert.confirm('rep.importDiscards', {}, 'rep.importExcel'))) return;
    const fd = new FormData();
    fd.append('file', f);
    this.saving = true;
    this.http.POST(ReportsController.importWorkforce, fd, [], true).subscribe((res) => {
      this.saving = false;
      if (res?.isSuccess) {
        this.alert.success('rep.imported', { n: res.data });
        this.load();
      } else this.alert.fromResponse(res);
    });
  }
}
