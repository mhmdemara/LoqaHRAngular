import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AssetController } from 'src/base/APIs/AssetController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { ASSET_PRIORITIES, Asset, AssetClassification, AssetUpdateRequest } from './assets.models';

/**
 * Request an edit of an asset (admin / ITSupport). Every field can change except the asset number;
 * the financial fields (group, type, acquisition date) are D365 only and shown read-only.
 * The request goes to the approval workflow; after the final approval it is applied and sent to D365.
 */
@Component({
  selector: 'app-asset-edit-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'assets.edit.title' | translate }} <span dir="ltr">{{ data.asset.assetId }}</span></h2>
    <mat-dialog-content [formGroup]="form" class="shift-form">
      <div class="ess-note m-b-12">{{ 'assets.edit.note' | translate }}</div>

      <div class="readonly-grid">
        <div><small>{{ 'assets.fields.assetId' | translate }}</small><strong dir="ltr">{{ data.asset.assetId }}</strong></div>
        <div><small>{{ 'assets.fields.assetGroup' | translate }}</small><span dir="ltr">{{ data.asset.assetGroup || '—' }}</span></div>
        <div><small>{{ 'assets.fields.assetType' | translate }}</small><span>{{ data.asset.assetType || '—' }}</span></div>
        <div><small>{{ 'assets.fields.acquisitionDate' | translate }}</small><span>{{ data.asset.acquisitionDate | date: 'yyyy-MM-dd' }}</span></div>
        <div><small>{{ 'assets.fields.department' | translate }}</small><span>{{ data.asset.departmentCode || '—' }}</span></div>
        <div><small>{{ 'assets.fields.branch' | translate }}</small><span>{{ data.asset.branchCode || '—' }}</span></div>
      </div>

      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.assetName' | translate }}</mat-label>
          <input matInput formControlName="assetName" maxlength="120" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.classification' | translate }}</mat-label>
          <mat-select formControlName="classification">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let c of classifications" [value]="c.code">{{ c.code }} · {{ c.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.priority' | translate }}</mat-label>
          <mat-select formControlName="priority">
            <mat-option *ngFor="let p of priorities" [value]="p">{{ 'assets.priority.' + p | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.expectedDeliveryDate' | translate }}</mat-label>
          <input matInput type="date" formControlName="expectedDeliveryDate" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.workerCode' | translate }}</mat-label>
          <input matInput formControlName="workerCode" maxlength="30" dir="ltr" />
          <mat-hint>{{ 'assets.edit.workerCodeHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.location' | translate }}</mat-label>
          <input matInput formControlName="location" maxlength="120" dir="ltr" />
          <mat-hint>{{ 'assets.edit.locationHint' | translate }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.roomNumber' | translate }}</mat-label>
          <input matInput formControlName="roomNumber" maxlength="120" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.barcode' | translate }}</mat-label>
          <input matInput formControlName="barcode" maxlength="500" dir="ltr" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.serialNum' | translate }}</mat-label>
          <input matInput formControlName="serialNum" maxlength="120" dir="ltr" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.make' | translate }}</mat-label>
          <input matInput formControlName="make" maxlength="120" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.model' | translate }}</mat-label>
          <input matInput formControlName="model" maxlength="120" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.modelYear' | translate }}</mat-label>
          <input matInput formControlName="modelYear" maxlength="20" dir="ltr" />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
        <mat-label>{{ 'assets.edit.reason' | translate }}</mat-label>
        <textarea matInput formControlName="reason" maxlength="500" rows="2"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="busy || form.invalid">
        <mat-icon>send</mat-icon>{{ 'assets.edit.send' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./assets.scss'],
})
export class AssetEditDialogComponent implements OnInit {
  readonly priorities = ASSET_PRIORITIES;
  classifications: AssetClassification[] = [];
  busy = false;
  form: FormGroup;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { asset: Asset },
    private ref: MatDialogRef<AssetEditDialogComponent>,
    private fb: FormBuilder,
    private http: HttpService,
    private alert: AlertService
  ) {
    const a = data.asset;
    this.form = this.fb.group({
      assetName: [a.assetName ?? '', [Validators.required, Validators.maxLength(120)]],
      classification: [a.classification ?? null],
      priority: [a.priority ?? 'None'],
      expectedDeliveryDate: [a.expectedDeliveryDate ? String(a.expectedDeliveryDate).substring(0, 10) : null],
      workerCode: [a.workerCode ?? ''],
      location: [a.location ?? ''],
      roomNumber: [a.roomNumber ?? ''],
      barcode: [a.barcode ?? ''],
      serialNum: [a.serialNum ?? ''],
      make: [a.make ?? ''],
      model: [a.model ?? ''],
      modelYear: [a.modelYear ?? ''],
      reason: [''],
    });
  }

  ngOnInit(): void {
    this.http.GET(AssetController.classifications).subscribe((res) => {
      this.classifications = res.isSuccess && Array.isArray(res.data) ? res.data : [];
      // keep the current value selectable even when D365 does not list it
      const cur = this.data.asset.classification;
      if (cur && !this.classifications.some((c) => c.code === cur))
        this.classifications = [{ code: cur, name: this.data.asset.classificationName || cur }, ...this.classifications];
    });
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    const body: AssetUpdateRequest = {
      ...v,
      assetId: this.data.asset.assetId, // never editable
      expectedDeliveryDate: v.expectedDeliveryDate ? `${v.expectedDeliveryDate}T00:00:00` : null,
    };
    this.busy = true;
    this.http.POST(AssetController.requestUpdate, body).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'assets.edit.sent')) this.ref.close(true);
    });
  }
}
