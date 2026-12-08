import { Component, Injector, OnInit } from '@angular/core';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { TeamEvalResult } from '../../evaluation360.models';

/** Manager: 360 progress and results of direct reports. */
@Component({
  selector: 'app-e360-team-results',
  template: `
    <div class="ess-page-header">
      <div>
        <h2 class="ess-page-title">{{ 'evaluation.team.title' | translate }}</h2>
        <div class="ess-page-subtitle">{{ 'evaluation.team.subtitle' | translate }}</div>
      </div>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" style="width: 260px" *ngIf="cycles.length">
        <mat-label>{{ 'evaluation.cycles.cycle' | translate }}</mat-label>
        <mat-select [(ngModel)]="cycleId" (selectionChange)="applyFilter()">
          <mat-option [value]="0">{{ 'evaluation.common.all' | translate }}</mat-option>
          <mat-option *ngFor="let c of cycles" [value]="c.id">{{ c.name }}</mat-option>
        </mat-select>
      </mat-form-field>
    </div>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="ess-table-wrap" *ngIf="rows.length; else empty">
          <table mat-table [dataSource]="rows" class="w-100 ess-table">
            <ng-container matColumnDef="employee">
              <th mat-header-cell *matHeaderCellDef class="f-w-600">{{ 'evaluation.common.employee' | translate }}</th>
              <td mat-cell *matCellDef="let r"><span class="f-w-600">{{ r.employeeName }}</span><span class="ess-sub">{{ r.jobName }}</span></td>
            </ng-container>
            <ng-container matColumnDef="cycle">
              <th mat-header-cell *matHeaderCellDef class="f-w-600">{{ 'evaluation.cycles.cycle' | translate }}</th>
              <td mat-cell *matCellDef="let r">{{ r.cycleName }} <app-status-badge [status]="r.cycleStatus"></app-status-badge></td>
            </ng-container>
            <ng-container matColumnDef="progress">
              <th mat-header-cell *matHeaderCellDef class="f-w-600">{{ 'evaluation.cycleDetail.raters' | translate }}</th>
              <td mat-cell *matCellDef="let r" style="min-width: 150px">
                <div class="ess-progress">
                  <mat-progress-bar mode="determinate" [value]="r.totalRaters ? (r.submittedRaters * 100) / r.totalRaters : 0"></mat-progress-bar>
                  <span class="ess-progress-text">{{ r.submittedRaters }}/{{ r.totalRaters }}</span>
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="score">
              <th mat-header-cell *matHeaderCellDef class="f-w-600 ess-num">{{ 'evaluation.common.score' | translate }}</th>
              <td mat-cell *matCellDef="let r" class="ess-num f-w-600">{{ r.finalScore != null ? (r.finalScore | number: '1.0-1') + '%' : '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let r">
                <div class="ess-actions">
                  <button mat-stroked-button color="primary" *ngIf="r.cycleStatus === 'Closed' || r.cycleStatus === 'Published'" (click)="open(r)">
                    <mat-icon>assessment</mat-icon> {{ 'evaluation.report.title' | translate }}
                  </button>
                </div>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <ng-template #empty><div class="ess-empty"><mat-icon>groups</mat-icon><p>{{ 'evaluation.team.empty' | translate }}</p></div></ng-template>
      </mat-card-content>
    </mat-card>`,
})
export class TeamResultsComponent extends BaseService implements OnInit {
  all: TeamEvalResult[] = [];
  rows: TeamEvalResult[] = [];
  cycles: { id: number; name: string }[] = [];
  cycleId = 0;
  loading = true;
  columns = ['employee', 'cycle', 'progress', 'score', 'actions'];

  constructor(public override injector: Injector, private httpService: HttpService, private alert: AlertService) {
    super(injector);
  }

  ngOnInit(): void {
    this.httpService.GET(Evaluation360Controller.getTeamResults).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.all = res.data ?? [];
      const seen = new Map<number, string>();
      this.all.forEach((r) => seen.set(r.cycleId, r.cycleName));
      this.cycles = [...seen].map(([id, name]) => ({ id, name }));
      this.cycleId = this.cycles[0]?.id ?? 0;
      this.applyFilter();
    });
  }

  applyFilter(): void {
    this.rows = this.cycleId ? this.all.filter((r) => r.cycleId === this.cycleId) : this.all;
  }

  open(r: TeamEvalResult): void {
    this.router.navigate(['/evaluation/report', r.participantId]);
  }
}
