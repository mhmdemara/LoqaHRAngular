import { Component, OnInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { ErpSyncController } from 'src/base/APIs/AssetController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { ERP_ENTITIES, ErpOutboxRow, ErpOutboxStatus } from './assets.models';

/**
 * /assets/erp-sync — what goes to D365: approved leaves, loans, resignations (end of service), bank installations,
 * clearances, business trips and asset changes. The background job sends them every 10 minutes and retries
 * failures; data problems (e.g. a type without an ERP code) wait here for a fix and "Retry".
 */
@Component({
  selector: 'app-erp-sync',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="ess-note m-b-12">{{ 'erpSync.intro' | translate }}</div>
        <div class="filters">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
            <mat-label>{{ 'erpSync.statusLabel' | translate }}</mat-label>
            <mat-select [(ngModel)]="status" (selectionChange)="reload()">
              <mat-option [value]="null">{{ 'assets.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ 'erpSync.status.' + s | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'erpSync.entity' | translate }}</mat-label>
            <mat-select [(ngModel)]="entity" (selectionChange)="reload()">
              <mat-option [value]="null">{{ 'assets.all' | translate }}</mat-option>
              <mat-option *ngFor="let e of entities" [value]="e">{{ 'erpSync.entities.' + e | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-flat-button color="primary" type="button" (click)="runNow()" [disabled]="busy"><mat-icon>play_arrow</mat-icon>{{ 'erpSync.runNow' | translate }}</button>
          <button mat-stroked-button type="button" (click)="reload()"><mat-icon>refresh</mat-icon>{{ 'erpSync.refresh' | translate }}</button>
        </div>

        <details class="m-b-12">
          <summary>{{ 'erpSync.enqueueTitle' | translate }}</summary>
          <div class="filters m-t-8">
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>{{ 'erpSync.entity' | translate }}</mat-label>
              <mat-select [(ngModel)]="newEntity">
                <mat-option *ngFor="let e of entities" [value]="e">{{ 'erpSync.entities.' + e | translate }}</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
              <mat-label>{{ 'erpSync.requestNo' | translate }}</mat-label>
              <input matInput type="number" min="1" [(ngModel)]="newId" />
            </mat-form-field>
            <button mat-stroked-button type="button" (click)="enqueue()" [disabled]="busy || !newEntity || !newId"><mat-icon>add_task</mat-icon>{{ 'erpSync.enqueue' | translate }}</button>
          </div>
          <small class="muted-text">{{ 'erpSync.enqueueHint' | translate }}</small>
        </details>

        <div class="table-responsive">
          <table mat-table [dataSource]="rows" class="w-100" [hidden]="!rows.length">
            <ng-container matColumnDef="entity">
              <th mat-header-cell *matHeaderCellDef>{{ 'erpSync.entity' | translate }}</th>
              <td mat-cell *matCellDef="let r"><div>{{ 'erpSync.entities.' + r.targetEntity | translate }}</div><small class="muted-text">#{{ r.entityId }}</small></td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'erpSync.statusLabel' | translate }}</th>
              <td mat-cell *matCellDef="let r"><span class="ess-chip" [ngClass]="statusClass(r.status)">{{ 'erpSync.status.' + r.status | translate }}</span></td>
            </ng-container>
            <ng-container matColumnDef="attempts">
              <th mat-header-cell *matHeaderCellDef>{{ 'erpSync.attempts' | translate }}</th>
              <td mat-cell *matCellDef="let r" class="num">{{ r.attempts }}</td>
            </ng-container>
            <ng-container matColumnDef="when">
              <th mat-header-cell *matHeaderCellDef>{{ 'erpSync.when' | translate }}</th>
              <td mat-cell *matCellDef="let r">
                <small *ngIf="r.status === 'Sent'">{{ r.sentAt | date: 'short' }}</small>
                <small *ngIf="r.status === 'Pending'">{{ 'erpSync.next' | translate }} {{ r.nextAttemptAt | date: 'short' }}</small>
                <small class="muted-text" *ngIf="r.status !== 'Sent' && r.status !== 'Pending'">{{ r.createdAt | date: 'short' }}</small>
              </td>
            </ng-container>
            <ng-container matColumnDef="message">
              <th mat-header-cell *matHeaderCellDef>{{ 'erpSync.message' | translate }}</th>
              <td mat-cell *matCellDef="let r">
                <div class="error-text" *ngIf="r.lastError">{{ r.lastError }}</div>
                <small class="muted-text" *ngIf="!r.lastError && r.erpReference">{{ r.erpReference }}</small>
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let r" class="nowrap">
                <button mat-icon-button type="button" *ngIf="r.status !== 'Sent'" (click)="retry(r)" [matTooltip]="'erpSync.retry' | translate"><mat-icon>replay</mat-icon></button>
                <button mat-icon-button type="button" *ngIf="r.status === 'Pending' || r.status === 'Failed'" (click)="skip(r)" [matTooltip]="'erpSync.skip' | translate"><mat-icon>block</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        </div>
        <div class="empty" *ngIf="!loading && !rows.length">{{ 'erpSync.empty' | translate }}</div>
        <mat-paginator [length]="total" [pageIndex]="pageIndex - 1" [pageSize]="pageSize" [pageSizeOptions]="[25, 50, 100]" (page)="page($event)" [hidden]="!total"></mat-paginator>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./assets.scss'],
})
export class ErpSyncComponent implements OnInit {
  readonly statuses: ErpOutboxStatus[] = ['Pending', 'Failed', 'Sent', 'Skipped'];
  readonly entities = ERP_ENTITIES;
  readonly cols = ['entity', 'status', 'attempts', 'when', 'message', 'actions'];
  rows: ErpOutboxRow[] = [];
  total = 0;
  pageIndex = 1;
  pageSize = 50;
  status: ErpOutboxStatus | null = null;
  entity: string | null = null;
  newEntity: string | null = null;
  newId: number | null = null;
  loading = false;
  busy = false;

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.load();
  }

  statusClass(s: string): string {
    return s === 'Sent' ? 'success' : s === 'Failed' ? 'danger' : s === 'Skipped' ? 'muted' : '';
  }

  reload(): void {
    this.pageIndex = 1;
    this.load();
  }

  page(e: PageEvent): void {
    this.pageIndex = e.pageIndex + 1;
    this.pageSize = e.pageSize;
    this.load();
  }

  load(): void {
    const params: { key: string; value: any }[] = [
      { key: 'PageIndex', value: this.pageIndex },
      { key: 'PageSize', value: this.pageSize },
    ];
    if (this.status) params.push({ key: 'Status', value: this.status });
    if (this.entity) params.push({ key: 'TargetEntity', value: this.entity });
    this.loading = true;
    this.http.GET(ErpSyncController.getAll, params).subscribe((res) => {
      this.loading = false;
      this.rows = res.isSuccess && Array.isArray(res.data) ? res.data : [];
      this.total = (res as any).dataPages?.total ?? this.rows.length;
    });
  }

  retry(r: ErpOutboxRow): void {
    this.post(`${ErpSyncController.retry}/${r.id}`, null, 'erpSync.queued');
  }

  async skip(r: ErpOutboxRow): Promise<void> {
    if (!(await this.alert.confirm('erpSync.confirmSkip', {}, 'actions.confirm', true))) return;
    this.post(`${ErpSyncController.skip}/${r.id}`, null, 'erpSync.skipped');
  }

  enqueue(): void {
    this.post(ErpSyncController.enqueue, { targetEntity: this.newEntity, entityId: this.newId }, 'erpSync.queued');
  }

  runNow(): void {
    this.post(ErpSyncController.runNow, null, 'erpSync.started');
  }

  private post(url: string, body: any, successKey: string): void {
    this.busy = true;
    this.http.POST(url, body).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, successKey)) this.load();
    });
  }
}
