import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AssetController } from 'src/base/APIs/AssetController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { ASSET_PRIORITIES, Asset, AssetBranch, AssetClassification, AssetUpdateRequest } from './assets.models';

/**
 * Correct an asset's values (admin / ITSupport). Every field can change except the asset number;
 * the financial fields (group, type, acquisition date) are D365 only and shown read-only.
 * Saved directly on the asset, then sent to D365. A change of the branch sends the asset for approval again.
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
      </div>

      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.assetName' | translate }}</mat-label>
          <input matInput formControlName="assetName" maxlength="120" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'assets.fields.branch' | translate }}</mat-label>
          <mat-select formControlName="branchCode">
            <mat-option *ngFor="let b of branches" [value]="b.code"><span dir="ltr">{{ b.code }}</span><ng-container *ngIf="b.name !== b.code"> · {{ b.name }}</ng-container></mat-option>
          </mat-select>
          <mat-hint *ngIf="branchChanged" style="color:#b45309">{{ 'assets.edit.branchHint' | translate }}</mat-hint>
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
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="busy || form.invalid">
        <mat-icon>save</mat-icon>{{ 'actions.save' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./assets.scss'],
})
export class AssetEditDialogComponent implements OnInit {
  readonly priorities = ASSET_PRIORITIES;
  classifications: AssetClassification[] = [];
  branches: AssetBranch[] = [];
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
      branchCode: [a.branchCode || null],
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
    });
  }

  get branchChanged(): boolean {
    const v = this.form.value.branchCode;
    return !!v && (v || '').toLowerCase() !== (this.data.asset.branchCode || '').toLowerCase();
  }

  ngOnInit(): void {
    this.http.GET(AssetController.branches).subscribe((res) => {
      this.branches = res.isSuccess && Array.isArray(res.data) ? res.data : [];
      const cur = this.data.asset.branchCode;
      if (cur && !this.branches.some((b) => b.code.toLowerCase() === cur.toLowerCase())) this.branches = [{ code: cur, name: cur }, ...this.branches];
    });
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
    this.http.POST(AssetController.update, body).subscribe((res) => {
      this.busy = false;
      if (!this.alert.fromResponse(res)) return;
      const d: any = res.data || {};
      if (d.branchChanged && d.workflowError) this.alert.error('assets.edit.workflowNotStarted', [d.workflowError]);
      else this.alert.success(d.branchChanged ? 'assets.edit.savedBranch' : 'assets.edit.saved');
      this.ref.close(true);
    });
  }
}
