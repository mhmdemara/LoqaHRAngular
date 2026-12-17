import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AssetController } from 'src/base/APIs/AssetController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { Asset, AssetChangeRequest } from './assets.models';

/** One asset, with its change requests (status of the approval and of the D365 update). */
@Component({
  selector: 'app-asset-details-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.asset.assetName }} <small class="muted-text" dir="ltr">{{ data.asset.assetId }}</small></h2>
    <mat-dialog-content>
      <div class="readonly-grid">
        <div><small>{{ 'assets.fields.classification' | translate }}</small>{{ data.asset.classificationName || data.asset.classification || '—' }}</div>
        <div><small>{{ 'assets.fields.priority' | translate }}</small>{{ 'assets.priority.' + (data.asset.priority || 'None') | translate }}</div>
        <div><small>{{ 'assets.fields.expectedDeliveryDate' | translate }}</small>{{ data.asset.expectedDeliveryDate ? (data.asset.expectedDeliveryDate | date: 'yyyy-MM-dd') : '—' }}</div>
        <div><small>{{ 'assets.fields.responsible' | translate }}</small>{{ data.asset.workerName || '—' }} <span dir="ltr">{{ data.asset.workerCode }}</span></div>
        <div><small>{{ 'assets.fields.location' | translate }}</small>{{ data.asset.location || '—' }}</div>
        <div><small>{{ 'assets.fields.roomNumber' | translate }}</small>{{ data.asset.roomNumber || '—' }}</div>
        <div><small>{{ 'assets.fields.serialNum' | translate }}</small><span dir="ltr">{{ data.asset.serialNum || '—' }}</span></div>
        <div><small>{{ 'assets.fields.barcode' | translate }}</small><span dir="ltr">{{ data.asset.barcode || '—' }}</span></div>
        <div><small>{{ 'assets.fields.make' | translate }} / {{ 'assets.fields.model' | translate }}</small>{{ data.asset.make || '—' }} {{ data.asset.model }} {{ data.asset.modelYear }}</div>
        <div><small>{{ 'assets.fields.assetGroup' | translate }}</small><span dir="ltr">{{ data.asset.assetGroup || '—' }}</span></div>
        <div><small>{{ 'assets.fields.assetType' | translate }}</small>{{ data.asset.assetType || '—' }}</div>
        <div><small>{{ 'assets.fields.acquisitionDate' | translate }}</small>{{ data.asset.acquisitionDate | date: 'yyyy-MM-dd' }}</div>
      </div>

      <ng-container *ngIf="data.canEdit">
        <h4 class="m-b-8">{{ 'assets.requests.title' | translate }}</h4>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="empty" *ngIf="!loading && !requests.length">{{ 'assets.requests.empty' | translate }}</div>
        <div class="approval-card" *ngFor="let r of requests">
          <div class="head">
            <div>
              <strong>#{{ r.id }}</strong> · {{ r.requesterName }} · <small class="muted-text">{{ r.createdAt | date: 'short' }}</small>
            </div>
            <div class="nowrap">
              <span class="ess-chip success m-l-8" *ngIf="r.isNewAsset">{{ 'assets.newAsset' | translate }}</span>
              <span class="ess-chip" [ngClass]="statusClass(r.status)">{{ 'assets.status.' + r.status | translate }}</span>
              <span class="ess-chip m-l-8" *ngIf="r.erpStatus" [ngClass]="erpClass(r.erpStatus)">D365: {{ 'erpSync.status.' + r.erpStatus | translate }}</span>
              <button mat-button color="warn" type="button" *ngIf="r.status === 'Pending'" (click)="cancel(r)">{{ 'actions.cancel' | translate }}</button>
            </div>
          </div>
          <table class="changes">
            <tr *ngFor="let c of r.changes">
              <td>{{ 'assets.change.' + c.field | translate }}</td>
              <td class="from">{{ c.from || '—' }}</td>
              <td class="to">{{ c.to || '—' }}</td>
            </tr>
          </table>
          <div class="muted-text m-t-8" *ngIf="r.reason && !r.isNewAsset">{{ r.reason }}</div>
          <div class="error-text m-t-8" *ngIf="r.erpError">{{ r.erpError }}</div>
        </div>
      </ng-container>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="changed">{{ 'actions.close' | translate }}</button>
      <button mat-flat-button color="primary" type="button" *ngIf="data.canEdit && !hasPending" mat-dialog-close="edit">
        <mat-icon>edit</mat-icon>{{ 'assets.edit.title' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./assets.scss'],
})
export class AssetDetailsDialogComponent implements OnInit {
  requests: AssetChangeRequest[] = [];
  loading = false;
  changed = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { asset: Asset; canEdit: boolean },
    private ref: MatDialogRef<AssetDetailsDialogComponent>,
    private http: HttpService,
    private alert: AlertService
  ) {}

  get hasPending(): boolean {
    return this.requests.some((r) => r.status === 'Pending') || !!this.data.asset.pendingChangeRequestId;
  }

  ngOnInit(): void {
    if (this.data.canEdit) this.loadRequests();
  }

  loadRequests(): void {
    this.loading = true;
    this.http.GET(AssetController.changeRequests, [{ key: 'assetId', value: this.data.asset.assetId as any }]).subscribe((res) => {
      this.loading = false;
      this.requests = res.isSuccess && Array.isArray(res.data) ? res.data : [];
    });
  }

  statusClass(s: string): string {
    return s === 'Approved' ? 'success' : s === 'Rejected' ? 'danger' : s === 'Pending' ? '' : 'muted';
  }

  erpClass(s: string): string {
    return s === 'Sent' ? 'success' : s === 'Failed' ? 'danger' : 'muted';
  }

  async cancel(r: AssetChangeRequest): Promise<void> {
    if (!(await this.alert.confirm('assets.requests.confirmCancel', { id: r.id }, 'actions.confirm', true))) return;
    this.http.POST(`${AssetController.cancelRequest}/${r.id}`).subscribe((res) => {
      if (this.alert.fromResponse(res, 'assets.requests.cancelled')) {
        this.changed = true;
        this.data.asset.pendingChangeRequestId = null;
        this.loadRequests();
      }
    });
  }
}
