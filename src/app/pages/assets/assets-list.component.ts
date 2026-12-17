import { ActivatedRoute } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { AuthService } from 'src/app/services/business/auth.service';
import { AssetController } from 'src/base/APIs/AssetController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AssetDetailsDialogComponent } from './asset-details-dialog.component';
import { AssetEditDialogComponent } from './asset-edit-dialog.component';
import { ASSET_PRIORITIES, Asset, AssetClassification } from './assets.models';

/**
 * /assets/list — fixed assets from D365. Admin / ITSupport / HR see every asset (or one employee's by e-mail);
 * other employees see the assets they are responsible for. Admin / ITSupport correct the values directly
 * (sent to D365 afterwards); a new asset and a branch change go to approval.
 */
@Component({
  selector: 'app-assets-list',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="filters">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'actions.search' | translate }}</mat-label>
            <input matInput [(ngModel)]="search" (keyup.enter)="reload()" [placeholder]="'assets.searchHint' | translate" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="canSeeAll">
            <mat-label>{{ 'assets.employeeEmail' | translate }}</mat-label>
            <input matInput type="email" [(ngModel)]="email" (keyup.enter)="reload()" dir="ltr" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
            <mat-label>{{ 'assets.fields.classification' | translate }}</mat-label>
            <mat-select [(ngModel)]="classification" (selectionChange)="reload()">
              <mat-option [value]="null">{{ 'assets.all' | translate }}</mat-option>
              <mat-option *ngFor="let c of classifications" [value]="c.code">{{ c.name || c.code }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
            <mat-label>{{ 'assets.fields.priority' | translate }}</mat-label>
            <mat-select [(ngModel)]="priority" (selectionChange)="reload()">
              <mat-option [value]="null">{{ 'assets.all' | translate }}</mat-option>
              <mat-option *ngFor="let p of priorities" [value]="p">{{ 'assets.priority.' + p | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow" *ngIf="canSeeAll">
            <mat-label>D365</mat-label>
            <mat-select [(ngModel)]="erpFilter" (selectionChange)="reload()">
              <mat-option [value]="null">{{ 'assets.all' | translate }}</mat-option>
              <mat-option [value]="true">{{ 'assets.erp.waiting' | translate }}</mat-option>
              <mat-option [value]="false">{{ 'assets.erp.upToDate' | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow" *ngIf="canSeeAll">
            <mat-label>{{ 'assets.workflow.title' | translate }}</mat-label>
            <mat-select [(ngModel)]="workflowFilter" (selectionChange)="reload()">
              <mat-option [value]="null">{{ 'assets.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of workflowStatuses" [value]="s">{{ 'assets.status.' + s | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-flat-button color="primary" type="button" (click)="reload()"><mat-icon>search</mat-icon>{{ 'actions.search' | translate }}</button>
          <button mat-stroked-button type="button" *ngIf="canEdit" (click)="sync()" [disabled]="busy">
            <mat-icon>sync</mat-icon>{{ 'assets.syncFromErp' | translate }}
          </button>
        </div>

        <div class="table-responsive">
          <table mat-table [dataSource]="rows" class="w-100" [hidden]="!rows.length">
            <ng-container matColumnDef="asset">
              <th mat-header-cell *matHeaderCellDef>{{ 'assets.fields.asset' | translate }}</th>
              <td mat-cell *matCellDef="let a"><div class="worker">{{ a.assetName }}</div><small class="muted-text" dir="ltr">{{ a.assetId }}</small></td>
            </ng-container>
            <ng-container matColumnDef="classification">
              <th mat-header-cell *matHeaderCellDef>{{ 'assets.fields.classification' | translate }}</th>
              <td mat-cell *matCellDef="let a">{{ a.classificationName || a.classification || '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="priority">
              <th mat-header-cell *matHeaderCellDef>{{ 'assets.fields.priority' | translate }}</th>
              <td mat-cell *matCellDef="let a">
                <span class="ess-chip" [ngClass]="'prio-' + (a.priority || 'None')" *ngIf="a.priority && a.priority !== 'None'">{{ 'assets.priority.' + a.priority | translate }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="worker">
              <th mat-header-cell *matHeaderCellDef>{{ 'assets.fields.responsible' | translate }}</th>
              <td mat-cell *matCellDef="let a"><div>{{ a.workerName || '—' }}</div><small class="muted-text" dir="ltr">{{ a.workerCode }}</small></td>
            </ng-container>
            <ng-container matColumnDef="location">
              <th mat-header-cell *matHeaderCellDef>{{ 'assets.fields.location' | translate }}</th>
              <td mat-cell *matCellDef="let a">{{ a.location || '—' }}<small class="muted-text" *ngIf="a.roomNumber"> · {{ a.roomNumber }}</small></td>
            </ng-container>
            <ng-container matColumnDef="delivery">
              <th mat-header-cell *matHeaderCellDef>{{ 'assets.fields.expectedDeliveryDate' | translate }}</th>
              <td mat-cell *matCellDef="let a">{{ a.expectedDeliveryDate ? (a.expectedDeliveryDate | date: 'yyyy-MM-dd') : '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let a" class="nowrap" (click)="$event.stopPropagation()">
                <span class="ess-chip" *ngIf="a.workflowStatus === 'Pending'" [matTooltip]="'assets.workflow.reason.' + (a.workflowReason || 'NewAsset') | translate">{{ 'assets.status.Pending' | translate }}</span>
                <span class="ess-chip m-l-8" [ngClass]="a.erpStatus === 'Failed' ? 'danger' : 'muted'" *ngIf="a.needsErpUpdate" [matTooltip]="a.erpError || ''">
                  {{ (a.erpStatus === 'Failed' ? 'assets.erp.failed' : 'assets.erp.waiting') | translate }}
                </span>
                <button mat-icon-button type="button" (click)="view(a)" [matTooltip]="'actions.view' | translate"><mat-icon>visibility</mat-icon></button>
                <button mat-icon-button type="button" *ngIf="canEdit" (click)="edit(a)" [matTooltip]="'assets.edit.title' | translate"><mat-icon>edit</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols" class="clickable" (click)="view(r)"></tr>
          </table>
        </div>
        <div class="empty" *ngIf="!loading && !rows.length">{{ 'assets.empty' | translate }}</div>
        <mat-paginator [length]="total" [pageIndex]="pageIndex - 1" [pageSize]="pageSize" [pageSizeOptions]="[25, 50, 100]" (page)="page($event)" [hidden]="!total"></mat-paginator>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./assets.scss'],
})
export class AssetsListComponent implements OnInit {
  readonly priorities = ASSET_PRIORITIES.filter((p) => p !== 'None');
  readonly cols = ['asset', 'classification', 'priority', 'worker', 'location', 'delivery', 'actions'];
  rows: Asset[] = [];
  classifications: AssetClassification[] = [];
  total = 0;
  pageIndex = 1;
  pageSize = 50;
  search = '';
  email = '';
  classification: string | null = null;
  priority: string | null = null;
  erpFilter: boolean | null = null;
  workflowFilter: string | null = null;
  readonly workflowStatuses = ['Pending', 'Approved', 'Rejected'];
  loading = false;
  busy = false;
  readonly canSeeAll: boolean;
  readonly canEdit: boolean;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService, private route: ActivatedRoute) {
    this.canEdit = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.SuperAdmin, RolesEnum.ITSupport]);
    this.canSeeAll = this.canEdit || auth.checkIfRoleExists([RolesEnum.HR]);
  }

  ngOnInit(): void {
    // ?q= from the quick search opens the list on that asset
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.search = q;
    this.http.GET(AssetController.classifications).subscribe((res) => {
      this.classifications = res.isSuccess && Array.isArray(res.data) ? res.data : [];
    });
    this.load();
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
    const params = [
      { key: 'PageIndex', value: this.pageIndex },
      { key: 'PageSize', value: this.pageSize },
    ];
    if (this.search.trim()) params.push({ key: 'SearchProperty', value: this.search.trim() as any });
    if (this.canSeeAll && this.email.trim()) params.push({ key: 'Email', value: this.email.trim() as any });
    if (this.classification) params.push({ key: 'Classification', value: this.classification as any });
    if (this.priority) params.push({ key: 'Priority', value: this.priority as any });
    if (this.erpFilter !== null) params.push({ key: 'NeedsErpUpdate', value: this.erpFilter as any });
    if (this.workflowFilter) params.push({ key: 'WorkflowStatus', value: this.workflowFilter as any });
    this.loading = true;
    this.http.GET(AssetController.getAll, params).subscribe((res) => {
      this.loading = false;
      if (!res.isSuccess) {
        this.rows = [];
        this.total = 0;
        this.alert.fromResponse(res);
        return;
      }
      this.rows = Array.isArray(res.data) ? res.data : [];
      this.total = (res as any).dataPages?.total ?? this.rows.length;
    });
  }

  view(a: Asset): void {
    this.dialog
      .open(AssetDetailsDialogComponent, { data: { asset: a, canEdit: this.canEdit }, width: '820px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((r) => {
        if (r === 'edit') this.edit(a);
        else if (r) this.load();
      });
  }

  edit(a: Asset): void {
    this.dialog
      .open(AssetEditDialogComponent, { data: { asset: a }, width: '880px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((ok) => ok && this.load());
  }

  async sync(): Promise<void> {
    if (!(await this.alert.confirm('assets.confirmSync'))) return;
    this.busy = true;
    this.http.POST(AssetController.syncFromErp).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res)) {
        this.alert.success(res.message || 'shared.savedSuccessfully');
        this.load();
      }
    });
  }
}
