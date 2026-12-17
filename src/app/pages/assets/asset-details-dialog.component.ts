import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Asset } from './assets.models';

/**
 * One asset: its values, whether its last correction reached D365 (NeedsErpUpdate + outbox status),
 * and its approval (new asset / branch change). History of the corrections is in the audit log.
 */
@Component({
  selector: 'app-asset-details-dialog',
  template: `
    <h2 mat-dialog-title>{{ a.assetName }} <small class="muted-text" dir="ltr">{{ a.assetId }}</small></h2>
    <mat-dialog-content>
      <div class="readonly-grid">
        <div><small>{{ 'assets.fields.branch' | translate }}</small><span dir="ltr">{{ a.branchCode || '—' }}</span></div>
        <div><small>{{ 'assets.fields.classification' | translate }}</small>{{ a.classificationName || a.classification || '—' }}</div>
        <div><small>{{ 'assets.fields.priority' | translate }}</small>{{ 'assets.priority.' + (a.priority || 'None') | translate }}</div>
        <div><small>{{ 'assets.fields.expectedDeliveryDate' | translate }}</small>{{ a.expectedDeliveryDate ? (a.expectedDeliveryDate | date: 'yyyy-MM-dd') : '—' }}</div>
        <div><small>{{ 'assets.fields.responsible' | translate }}</small>{{ a.workerName || '—' }} <span dir="ltr">{{ a.workerCode }}</span></div>
        <div><small>{{ 'assets.fields.location' | translate }}</small>{{ a.location || '—' }}</div>
        <div><small>{{ 'assets.fields.roomNumber' | translate }}</small>{{ a.roomNumber || '—' }}</div>
        <div><small>{{ 'assets.fields.serialNum' | translate }}</small><span dir="ltr">{{ a.serialNum || '—' }}</span></div>
        <div><small>{{ 'assets.fields.barcode' | translate }}</small><span dir="ltr">{{ a.barcode || '—' }}</span></div>
        <div><small>{{ 'assets.fields.make' | translate }} / {{ 'assets.fields.model' | translate }}</small>{{ a.make || '—' }} {{ a.model }} {{ a.modelYear }}</div>
        <div><small>{{ 'assets.fields.assetGroup' | translate }}</small><span dir="ltr">{{ a.assetGroup || '—' }}</span></div>
        <div><small>{{ 'assets.fields.assetType' | translate }}</small>{{ a.assetType || '—' }}</div>
        <div><small>{{ 'assets.fields.acquisitionDate' | translate }}</small>{{ a.acquisitionDate | date: 'yyyy-MM-dd' }}</div>
      </div>

      <div class="approval-card">
        <div class="head">
          <strong>D365</strong>
          <span class="ess-chip" [ngClass]="a.needsErpUpdate ? (a.erpStatus === 'Failed' ? 'danger' : '') : 'success'">
            {{ (a.needsErpUpdate ? (a.erpStatus === 'Failed' ? 'assets.erp.failed' : 'assets.erp.waiting') : 'assets.erp.upToDate') | translate }}
          </span>
        </div>
        <div class="muted-text" *ngIf="a.valuesUpdatedAt">
          <small>{{ 'assets.erp.editedBy' | translate: { name: a.valuesUpdatedByName || '—', date: (a.valuesUpdatedAt | date: 'short') } }}</small>
        </div>
        <div class="muted-text" *ngIf="a.erpUpdatedAt">
          <small>{{ 'assets.erp.sentAt' | translate: { date: (a.erpUpdatedAt | date: 'short') } }}</small>
        </div>
        <div class="error-text m-t-8" *ngIf="a.erpError">{{ a.erpError }}</div>
      </div>

      <div class="approval-card" *ngIf="a.workflowStatus">
        <div class="head">
          <strong>{{ 'assets.workflow.reason.' + (a.workflowReason || 'NewAsset') | translate }}</strong>
          <span class="ess-chip" [ngClass]="statusClass(a.workflowStatus)">{{ 'assets.status.' + a.workflowStatus | translate }}</span>
        </div>
        <div class="muted-text" *ngIf="a.workflowReason === 'BranchChanged'">
          <small>{{ 'assets.fields.branch' | translate }}: <span dir="ltr">{{ a.previousBranchCode || '—' }} → {{ a.branchCode }}</span></small>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.close' | translate }}</button>
      <button mat-flat-button color="primary" type="button" *ngIf="data.canEdit" mat-dialog-close="edit">
        <mat-icon>edit</mat-icon>{{ 'assets.edit.title' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./assets.scss'],
})
export class AssetDetailsDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: { asset: Asset; canEdit: boolean }) {}

  get a(): Asset {
    return this.data.asset;
  }

  statusClass(s: string): string {
    return s === 'Approved' ? 'success' : s === 'Rejected' ? 'danger' : s === 'Pending' ? '' : 'muted';
  }
}
