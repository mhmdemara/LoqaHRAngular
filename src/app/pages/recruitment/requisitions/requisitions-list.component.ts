import { Component, Injector, OnInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecruitmentAccessService } from '../common/recruitment-common';
import { RecAccess, RecLookups, RequisitionListItem, RequisitionStatuses } from '../recruitment.models';

/**
 * Job requisitions. Managers see theirs (created / hiring manager), the recruitment team sees all.
 * Tab "waiting for an opening" = approved requisitions with vacancies not yet opened (HR follow-up).
 */
@Component({
  selector: 'app-rec-requisitions-list',
  template: `
    <app-page-header subtitleKey="recruitment.requisitions.subtitle">
      <button mat-flat-button color="primary" *ngIf="access?.canCreateRequisition" routerLink="/recruitment/requisitions/new">
        <mat-icon>add</mat-icon> {{ 'recruitment.requisitions.add' | translate }}
      </button>
    </app-page-header>

    <mat-button-toggle-group class="rec-tabs" [value]="tab" (change)="tab = $event.value; pageIndex = 1; load()" *ngIf="access?.isTeam">
      <mat-button-toggle value="all">{{ 'recruitment.requisitions.tabAll' | translate }}</mat-button-toggle>
      <mat-button-toggle value="mine">{{ 'recruitment.requisitions.tabMine' | translate }}</mat-button-toggle>
      <mat-button-toggle value="open">{{ 'recruitment.requisitions.tabWaiting' | translate }}</mat-button-toggle>
    </mat-button-toggle-group>

    <mat-card class="cardWithShadow ess-filter-card">
      <mat-card-content>
        <div>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'actions.search' | translate }}</mat-label>
            <input matInput [(ngModel)]="search" (keyup.enter)="pageIndex = 1; load()" [placeholder]="'recruitment.requisitions.searchHint' | translate" />
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
          <mat-form-field appearance="outline" *ngIf="tab !== 'open'">
            <mat-label>{{ 'recruitment.common.status' | translate }}</mat-label>
            <mat-select [(value)]="status" (selectionChange)="pageIndex = 1; load()">
              <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ 'statuses.' + s | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'recruitment.common.department' | translate }}</mat-label>
            <mat-select [(value)]="department" (selectionChange)="pageIndex = 1; load()">
              <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let d of lookups?.departments" [value]="d.value">{{ d.name }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
      </mat-card-content>
    </mat-card>

    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="ess-table-wrap" *ngIf="rows.length; else empty">
          <table mat-table [dataSource]="rows" class="w-100 ess-table">
            <ng-container matColumnDef="number">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.number' | translate }}</th>
              <td mat-cell *matCellDef="let r"><a class="text-primary f-w-600" [routerLink]="['/recruitment/requisitions', r.id]">{{ r.requisitionNumber }}</a>
                <span class="ess-sub">{{ r.createdAt | localizedDate: 'dd/MM/yyyy' }}</span></td>
            </ng-container>
            <ng-container matColumnDef="job">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.jobTitle' | translate }}</th>
              <td mat-cell *matCellDef="let r">{{ r.jobTitle }}<span class="ess-sub">{{ r.departmentName }}<ng-container *ngIf="r.branchName"> · {{ r.branchName }}</ng-container></span></td>
            </ng-container>
            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.requisitions.type' | translate }}</th>
              <td mat-cell *matCellDef="let r">{{ 'recruitment.enums.requisitionType.' + r.requestType | translate }}</td>
            </ng-container>
            <ng-container matColumnDef="vacancies">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.common.vacancies' | translate }}</th>
              <td mat-cell *matCellDef="let r" class="ess-num">{{ r.vacancies }}
                <span class="ess-sub" *ngIf="r.status === 'Approved' && r.vacanciesWithoutOpening">{{ 'recruitment.requisitions.withoutOpening' | translate: { n: r.vacanciesWithoutOpening } }}</span></td>
            </ng-container>
            <ng-container matColumnDef="budget">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.requisitions.planCheck' | translate }}</th>
              <td mat-cell *matCellDef="let r">
                <span class="ess-badge" [ngClass]="budgetTone(r.budgetStatus)">{{ 'recruitment.enums.budget.' + r.budgetStatus | translate }}</span>
                <span class="ess-sub text-warning" *ngIf="r.isBudgetException">{{ 'recruitment.requisitions.exception' | translate }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="manager">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.hiringManager' | translate }}</th>
              <td mat-cell *matCellDef="let r">{{ r.hiringManagerName || '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.status' | translate }}</th>
              <td mat-cell *matCellDef="let r"><app-status-badge [status]="r.status"></app-status-badge></td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let r">
                <div class="ess-actions">
                  <button mat-stroked-button color="primary" *ngIf="tab === 'open'" [routerLink]="['/recruitment/openings/new']" [queryParams]="{ requisitionId: r.id }">
                    <mat-icon>campaign</mat-icon>{{ 'recruitment.requisitions.createOpening' | translate }}
                  </button>
                  <button mat-icon-button color="primary" [routerLink]="['/recruitment/requisitions', r.id]" [matTooltip]="'actions.view' | translate"><mat-icon>open_in_new</mat-icon></button>
                </div>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator *ngIf="total > pageSize" [length]="total" [pageSize]="pageSize" [pageIndex]="pageIndex - 1" [pageSizeOptions]="[10, 25, 50]" (page)="page($event)"></mat-paginator>
        <ng-template #empty><div class="ess-empty"><mat-icon>assignment_add</mat-icon><p>{{ (tab === 'open' ? 'recruitment.requisitions.emptyWaiting' : 'recruitment.requisitions.empty') | translate }}</p></div></ng-template>
      </mat-card-content>
    </mat-card>`,
})
export class RequisitionsListComponent extends BaseService implements OnInit {
  rows: RequisitionListItem[] = [];
  access?: RecAccess;
  lookups?: RecLookups;
  statuses = RequisitionStatuses;
  loading = false;
  tab: 'all' | 'mine' | 'open' = 'all';
  search = '';
  status: string | null = null;
  department: string | null = null;
  pageIndex = 1;
  pageSize = 25;
  total = 0;
  columns = ['number', 'job', 'type', 'vacancies', 'budget', 'manager', 'status', 'actions'];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private rec: RecruitmentAccessService) {
    super(injector);
  }

  ngOnInit(): void {
    const t = this.activatedRoute.snapshot.queryParamMap.get('tab');
    if (t === 'open' || t === 'mine') this.tab = t;
    this.rec.access().subscribe((a) => { this.access = a; this.load(); });
    this.rec.lookups().subscribe((l) => (this.lookups = l));
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getRequisitions, [
      { key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }, { key: 'search', value: this.search },
      { key: 'status', value: this.tab === 'open' ? null : this.status }, { key: 'departmentCode', value: this.department },
      { key: 'mine', value: this.tab === 'mine' }, { key: 'openForOpenings', value: this.tab === 'open' },
    ]).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.rows = res.data ?? [];
      this.total = res.dataPages?.total ?? this.rows.length;
    });
  }

  page(e: PageEvent): void {
    this.pageIndex = e.pageIndex + 1;
    this.pageSize = e.pageSize;
    this.load();
  }

  budgetTone(s: string): string {
    return s === 'WithinPlan' ? 'bg-light-success text-success' : s === 'NoPlan' ? 'bg-light text-muted' : 'bg-light-error text-error';
  }
}
