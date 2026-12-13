import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import { ReportsController } from 'src/base/APIs/ReportsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { listOf } from '../../performance/performance.models';
import { BiKey, Dataset } from './reports.models';
import { BuilderText } from './builder.component';

/**
 * /reports/power-bi — keys of the Power BI data feed (shown once, limited to datasets, expiry, revoke)
 * and how to connect Power BI.
 */
@Component({
  selector: 'app-rep-bi-keys',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rep-grid">
          <div class="rep-panel">
            <div class="p-head"><mat-icon color="primary">hub</mat-icon><span class="p-title">{{ 'rep.bi.howTitle' | translate }}</span></div>
            <ol class="steps-list">
              <li>{{ 'rep.bi.step1' | translate }}</li>
              <li>{{ 'rep.bi.step2' | translate }}</li>
              <li>{{ 'rep.bi.step3' | translate }}</li>
              <li>{{ 'rep.bi.step4' | translate }}</li>
            </ol>
            <div class="code-block">{{ feed }}/data/employees
{{ feed }}/data/separations?from=2026-01-01&amp;to=2026-12-31
{{ feed }}/report/&lt;id&gt;
Header: X-Api-Key: lqbi_…</div>
          </div>
          <div class="rep-panel">
            <div class="p-head"><mat-icon color="primary">code</mat-icon><span class="p-title">{{ 'rep.bi.mTitle' | translate }}</span></div>
            <div class="code-block">{{ mQuery }}</div>
            <div class="muted-text small" style="margin-top: 6px">{{ 'rep.bi.mHint' | translate }}</div>
          </div>
        </div>
        <div class="rep-toolbar">
          <span class="p-title"><b>{{ 'rep.bi.keys' | translate }}</b></span>
          <mat-checkbox [(ngModel)]="showRevoked">{{ 'rep.bi.showRevoked' | translate }}</mat-checkbox>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="create()"><mat-icon>key</mat-icon>{{ 'rep.bi.newKey' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="table-wrap" *ngIf="shown.length; else none">
          <table class="rep-table">
            <thead>
              <tr>
                <th>{{ 'rep.bi.name' | translate }}</th><th>{{ 'rep.bi.key' | translate }}</th><th>{{ 'rep.bi.datasets' | translate }}</th>
                <th>{{ 'rep.bi.created' | translate }}</th><th>{{ 'rep.bi.expires' | translate }}</th><th>{{ 'rep.bi.lastUsed' | translate }}</th>
                <th>{{ 'rep.bi.status' | translate }}</th><th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let k of shown">
                <td>{{ k.name }}</td>
                <td dir="ltr"><code>{{ k.prefix }}…</code></td>
                <td style="white-space: normal">{{ k.datasets.length ? names(k.datasets) : ('rep.bi.allDatasets' | translate) }}</td>
                <td>{{ k.createdAt | date: 'yyyy-MM-dd' }}<small class="muted-text d-block" *ngIf="k.createdByName">{{ k.createdByName }}</small></td>
                <td>{{ k.expiresAt ? (k.expiresAt | date: 'yyyy-MM-dd') : '—' }}</td>
                <td>{{ k.lastUsedAt ? (k.lastUsedAt | date: 'yyyy-MM-dd HH:mm') : ('rep.bi.never' | translate) }}</td>
                <td><span class="pst" [ngClass]="statusTone(k)">{{ 'rep.bi.st.' + status(k) | translate }}</span></td>
                <td><button mat-button color="warn" *ngIf="!k.revokedAt" (click)="revoke(k)">{{ 'rep.bi.revoke' | translate }}</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'rep.bi.noKeys' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
  styles: [`.d-block { display: block; }`],
})
export class RepBiKeysComponent implements OnInit {
  keys: BiKey[] = [];
  datasets: Dataset[] = [];
  loading = false;
  showRevoked = false;
  readonly feed = ReportsController.biFeed;
  readonly mQuery =
    'let\n  Source = Json.Document(Web.Contents("' + ReportsController.biFeed + '",\n' +
    '    [RelativePath = "data/employees", Headers = [#"X-Api-Key" = "lqbi_…"]])),\n' +
    '  Table = Table.FromRecords(Source)\nin\n  Table';
  text: BuilderText;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, tr: TranslateService) {
    this.text = new BuilderText(tr);
  }

  ngOnInit(): void {
    this.http.GET(ReportsController.datasets).subscribe((r) => (this.datasets = listOf<Dataset>(r)));
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(ReportsController.biKeys).subscribe((res) => {
      this.loading = false;
      this.keys = listOf<BiKey>(res);
    });
  }

  get shown(): BiKey[] {
    return this.keys.filter((k) => this.showRevoked || !k.revokedAt);
  }

  names(keys: string[]): string {
    return keys.map((k) => this.text.dataset(k)).join('، ');
  }

  status(k: BiKey): string {
    if (k.revokedAt) return 'revoked';
    if (k.expiresAt && new Date(k.expiresAt) < new Date()) return 'expired';
    return 'active';
  }

  statusTone(k: BiKey): string {
    return { active: 'ok', expired: 'warn', revoked: 'bad' }[this.status(k)] ?? '';
  }

  create(): void {
    this.dialog
      .open(BiKeyDialogComponent, { width: '560px', data: { datasets: this.datasets } })
      .afterClosed()
      .subscribe((v) => {
        if (!v) return;
        this.http.POST(ReportsController.createBiKey, v).subscribe((res) => {
          if (!res?.isSuccess) {
            this.alert.fromResponse(res);
            return;
          }
          this.load();
          this.dialog.open(BiSecretDialogComponent, { width: '560px', disableClose: true, data: res.data.secret });
        });
      });
  }

  async revoke(k: BiKey): Promise<void> {
    if (!(await this.alert.confirm('rep.bi.confirmRevoke', { name: k.name }, 'rep.bi.revoke', true))) return;
    this.http.POST(ReportsController.revokeBiKey, k.id).subscribe((res) => this.alert.fromResponse(res, 'shared.savedSuccessfully') && this.load());
  }
}

/** name, datasets and validity of a new key */
@Component({
  selector: 'app-rep-bi-key-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'rep.bi.newKey' | translate }}</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'rep.bi.name' | translate }}</mat-label>
        <input matInput [(ngModel)]="v.name" maxlength="100" [placeholder]="'rep.bi.namePlaceholder' | translate" cdkFocusInitial />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'rep.bi.datasets' | translate }}</mat-label>
        <mat-select [(ngModel)]="v.datasets" multiple>
          <mat-option *ngFor="let d of data.datasets" [value]="d.key">{{ text.dataset(d.key) }}</mat-option>
        </mat-select>
        <mat-hint>{{ 'rep.bi.datasetsHint' | translate }}</mat-hint>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" style="margin-top: 8px">
        <mat-label>{{ 'rep.bi.validity' | translate }}</mat-label>
        <mat-select [(ngModel)]="v.validDays">
          <mat-option [value]="90">{{ 'rep.bi.days' | translate: { n: 90 } }}</mat-option>
          <mat-option [value]="180">{{ 'rep.bi.days' | translate: { n: 180 } }}</mat-option>
          <mat-option [value]="365">{{ 'rep.bi.days' | translate: { n: 365 } }}</mat-option>
          <mat-option [value]="null">{{ 'rep.bi.noExpiry' | translate }}</mat-option>
        </mat-select>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!v.name.trim()" (click)="ref.close(v)">{{ 'rep.bi.create' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: [`.w-100 { width: 100%; }`],
})
export class BiKeyDialogComponent {
  v: { name: string; datasets: string[]; validDays: number | null } = { name: '', datasets: [], validDays: 365 };
  text: BuilderText;

  constructor(public ref: MatDialogRef<BiKeyDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: { datasets: Dataset[] }, tr: TranslateService) {
    this.text = new BuilderText(tr);
  }
}

/** the new key, shown once */
@Component({
  selector: 'app-rep-bi-secret-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'rep.bi.keyCreated' | translate }}</h2>
    <mat-dialog-content>
      <div class="notice"><mat-icon>warning</mat-icon><div>{{ 'rep.bi.onceWarning' | translate }}</div></div>
      <div class="secret">
        <span style="flex: 1 1 auto">{{ secret }}</span>
        <button mat-icon-button (click)="copy()" [attr.aria-label]="'actions.copy' | translate"><mat-icon>content_copy</mat-icon></button>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button color="primary" mat-dialog-close>{{ 'rep.bi.copiedClose' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./reports.scss'],
})
export class BiSecretDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public secret: string, private alert: AlertService) {}

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.secret);
      this.alert.success('rep.bi.copied');
    } catch {
      /* the key stays on screen to copy by hand */
    }
  }
}
