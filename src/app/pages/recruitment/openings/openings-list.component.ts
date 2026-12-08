import { Component, Injector, OnInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecruitmentAccessService } from '../common/recruitment-common';
import { OpeningListItem, OpeningStatuses, RecAccess } from '../recruitment.models';

/** Job openings (recruitment team: theirs + unassigned; hiring managers: their openings, read only). */
@Component({
  selector: 'app-rec-openings-list',
  template: `
    <app-page-header subtitleKey="recruitment.openings.subtitle">
      <a mat-stroked-button color="primary" *ngIf="access?.isTeam" routerLink="/recruitment/requisitions" [queryParams]="{ tab: 'open' }">
        <mat-icon>assignment_turned_in</mat-icon> {{ 'recruitment.requisitions.tabWaiting' | translate }}</a>
      <a mat-flat-button color="primary" *ngIf="access?.isHrAdmin" routerLink="/recruitment/openings/new" [queryParams]="{ exception: 1 }">
        <mat-icon>add</mat-icon> {{ 'recruitment.openings.addWithoutRequisition' | translate }}</a>
    </app-page-header>

    <mat-card class="cardWithShadow ess-filter-card">
      <mat-card-content>
        <div>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'actions.search' | translate }}</mat-label>
            <input matInput [(ngModel)]="search" (keyup.enter)="pageIndex = 1; load()" />
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'recruitment.common.status' | translate }}</mat-label>
            <mat-select [(value)]="status" (selectionChange)="pageIndex = 1; load()">
              <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ 'statuses.' + s | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-slide-toggle color="primary" class="rec-toggle" [(ngModel)]="mine" (change)="pageIndex = 1; load()">{{ 'recruitment.openings.mine' | translate }}</mat-slide-toggle>
        </div>
      </mat-card-content>
    </mat-card>

    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="ess-table-wrap" *ngIf="rows.length; else empty">
          <table mat-table [dataSource]="rows" class="w-100 ess-table">
            <ng-container matColumnDef="ref">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.reference' | translate }}</th>
              <td mat-cell *matCellDef="let o"><a class="text-primary f-w-600" [routerLink]="['/recruitment/openings', o.id]">{{ o.referenceNumber }}</a>
                <span class="ess-sub">{{ o.requisitionNumber || ('recruitment.openings.noRequisition' | translate) }}</span></td>
            </ng-container>
            <ng-container matColumnDef="title">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.title' | translate }}</th>
              <td mat-cell *matCellDef="let o">{{ o.title }}<span class="ess-sub">{{ o.departmentName }}<ng-container *ngIf="o.branchName"> · {{ o.branchName }}</ng-container> · {{ 'recruitment.enums.employmentType.' + o.employmentType | translate }}</span></td>
            </ng-container>
            <ng-container matColumnDef="vacancies">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.common.vacancies' | translate }}</th>
              <td mat-cell *matCellDef="let o" class="ess-num">{{ o.hiredCount }}/{{ o.vacancies }}</td>
            </ng-container>
            <ng-container matColumnDef="applications">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.applications.title' | translate }}</th>
              <td mat-cell *matCellDef="let o" class="ess-num">
                <a [routerLink]="['/recruitment/applications']" [queryParams]="{ opening: o.id }" class="f-w-600">{{ o.applicationsCount }}</a>
                <span class="ess-chip bg-light-primary text-primary m-l-4" *ngIf="o.newApplicationsCount">+{{ o.newApplicationsCount }} {{ 'recruitment.stages.New' | translate }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="recruiter">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.recruiter' | translate }}</th>
              <td mat-cell *matCellDef="let o">{{ o.recruiterName || '—' }}<span class="ess-sub">{{ o.hiringManagerName }}</span></td>
            </ng-container>
            <ng-container matColumnDef="dates">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.openings.closeDate' | translate }}</th>
              <td mat-cell *matCellDef="let o">{{ (o.closeDate | localizedDate: 'dd/MM/yyyy') || '—' }}<span class="ess-sub" *ngIf="!o.isPublic">{{ 'recruitment.openings.internalOnly' | translate }}</span></td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.status' | translate }}</th>
              <td mat-cell *matCellDef="let o"><app-status-badge [status]="o.status"></app-status-badge></td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator *ngIf="total > pageSize" [length]="total" [pageSize]="pageSize" [pageIndex]="pageIndex - 1" [pageSizeOptions]="[10, 25, 50]" (page)="page($event)"></mat-paginator>
        <ng-template #empty><div class="ess-empty"><mat-icon>campaign</mat-icon><p>{{ 'recruitment.openings.empty' | translate }}</p></div></ng-template>
      </mat-card-content>
    </mat-card>`,
})
export class OpeningsListComponent extends BaseService implements OnInit {
  rows: OpeningListItem[] = [];
  access?: RecAccess;
  statuses = OpeningStatuses;
  loading = false;
  search = '';
  status: string | null = null;
  mine = false;
  pageIndex = 1;
  pageSize = 25;
  total = 0;
  columns = ['ref', 'title', 'vacancies', 'applications', 'recruiter', 'dates', 'status'];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private rec: RecruitmentAccessService) {
    super(injector);
  }

  ngOnInit(): void {
    this.rec.access().subscribe((a) => (this.access = a));
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getOpenings, [
      { key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }, { key: 'search', value: this.search },
      { key: 'status', value: this.status }, { key: 'mine', value: this.mine },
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
}
