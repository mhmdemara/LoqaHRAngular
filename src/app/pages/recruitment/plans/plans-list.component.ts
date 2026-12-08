import { Component, Injector, OnInit } from '@angular/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { PlanListItem } from '../recruitment.models';

/** HR: manpower plans per fiscal year. */
@Component({
  selector: 'app-rec-plans-list',
  template: `
    <app-page-header subtitleKey="recruitment.plans.subtitle">
      <button mat-flat-button color="primary" routerLink="/recruitment/plans/new"><mat-icon>add</mat-icon> {{ 'recruitment.plans.add' | translate }}</button>
    </app-page-header>

    <mat-card class="cardWithShadow ess-filter-card">
      <mat-card-content>
        <div>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'recruitment.plans.fiscalYear' | translate }}</mat-label>
            <mat-select [(value)]="year" (selectionChange)="load()">
              <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let y of years" [value]="y">{{ y }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
      </mat-card-content>
    </mat-card>

    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="ess-table-wrap" *ngIf="plans.length; else empty">
          <table mat-table [dataSource]="plans" class="w-100 ess-table">
            <ng-container matColumnDef="number">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.number' | translate }}</th>
              <td mat-cell *matCellDef="let p"><a class="text-primary f-w-600" [routerLink]="['/recruitment/plans', p.id]">{{ p.planNumber }}</a></td>
            </ng-container>
            <ng-container matColumnDef="title">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.title' | translate }}</th>
              <td mat-cell *matCellDef="let p">{{ p.title }}<span class="ess-sub">{{ 'recruitment.plans.fiscalYear' | translate }} {{ p.fiscalYear }}</span></td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.status' | translate }}</th>
              <td mat-cell *matCellDef="let p"><app-status-badge [status]="p.status"></app-status-badge></td>
            </ng-container>
            <ng-container matColumnDef="lines">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.plans.lines' | translate }}</th>
              <td mat-cell *matCellDef="let p" class="ess-num">{{ p.linesCount }}</td>
            </ng-container>
            <ng-container matColumnDef="headcount">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.plans.approvedHeadcount' | translate }}</th>
              <td mat-cell *matCellDef="let p" class="ess-num">{{ p.approvedHeadcount }}</td>
            </ng-container>
            <ng-container matColumnDef="budget">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.plans.budget' | translate }}</th>
              <td mat-cell *matCellDef="let p" class="ess-num">{{ p.budget | number: '1.0-0' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <ng-template #empty><div class="ess-empty"><mat-icon>groups</mat-icon><p>{{ 'recruitment.plans.empty' | translate }}</p></div></ng-template>
      </mat-card-content>
    </mat-card>`,
})
export class PlansListComponent extends BaseService implements OnInit {
  plans: PlanListItem[] = [];
  loading = false;
  year: number | null = new Date().getFullYear();
  years = [-1, 0, 1, 2].map((d) => new Date().getFullYear() + d);
  columns = ['number', 'title', 'status', 'lines', 'headcount', 'budget'];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService) {
    super(injector);
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getPlans, [{ key: 'fiscalYear', value: this.year }]).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.plans = res.data ?? [];
    });
  }
}
