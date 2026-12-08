import { Component, Injector, OnInit } from '@angular/core';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { MyEvalResult } from '../../evaluation360.models';

/** Employee: published 360 results about me. */
@Component({
  selector: 'app-e360-my-results',
  template: `
    <div class="ess-page-header">
      <div>
        <h2 class="ess-page-title">{{ 'evaluation.myResults.title' | translate }}</h2>
        <div class="ess-page-subtitle">{{ 'evaluation.myResults.subtitle' | translate }}</div>
      </div>
      <a mat-stroked-button color="primary" routerLink="/evaluation/my-evaluations"><mat-icon>rate_review</mat-icon> {{ 'evaluation.myEvaluations.title' | translate }}</a>
    </div>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <mat-card class="cardWithShadow theme-card" *ngIf="!loading && !items.length">
      <mat-card-content><div class="ess-empty"><mat-icon>insights</mat-icon><p>{{ 'evaluation.myResults.empty' | translate }}</p></div></mat-card-content>
    </mat-card>
    <div class="ess-stats">
      <div class="ess-stat cursor-pointer" *ngFor="let r of items" (click)="open(r)">
        <div class="ess-stat-icon"><mat-icon>workspace_premium</mat-icon></div>
        <div style="flex: 1">
          <div class="f-w-600">{{ r.cycleName }}</div>
          <div class="ess-stat-label">{{ 'evaluation.myResults.published' | translate }} {{ r.publishedAt | localizedDate: 'dd/MM/yyyy' }}</div>
        </div>
        <div style="text-align: end">
          <div class="ess-stat-value text-primary">{{ r.finalScore != null ? (r.finalScore | number: '1.0-1') + '%' : '—' }}</div>
          <div class="ess-stat-label">{{ 'evaluation.report.overall' | translate }}</div>
        </div>
      </div>
    </div>`,
})
export class MyResultsComponent extends BaseService implements OnInit {
  items: MyEvalResult[] = [];
  loading = true;

  constructor(public override injector: Injector, private httpService: HttpService, private alert: AlertService) {
    super(injector);
  }

  ngOnInit(): void {
    this.httpService.GET(Evaluation360Controller.getMyResults).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.items = res.data ?? [];
    });
  }

  open(r: MyEvalResult): void {
    this.router.navigate(['/evaluation/report', r.participantId]);
  }
}
