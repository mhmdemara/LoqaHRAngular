import { BRAND_COLORS, CHART_PALETTE, CHART_UI } from 'src/base/config/brand';
import { Component, OnInit } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { RecruitmentAccessService } from '../common/recruitment-common';
import { OpeningListItem, RecAccess, RecLookups, RecruitmentDashboard, ReportKinds, ReportRows, apiDate } from '../recruitment.models';

const COLORS = CHART_PALETTE;

/** Section 18: indicators of the recruitment cycle (scope = jobs the user can see) + export lists. */
@Component({
  selector: 'app-rec-dashboard',
  template: `
    <app-page-header subtitleKey="recruitment.dashboard.subtitle">
      <button mat-stroked-button (click)="print()"><mat-icon>print</mat-icon>{{ 'tableTools.printPdf' | translate }}</button>
    </app-page-header>
    <mat-card class="cardWithShadow ess-filter-card rec-no-print">
      <mat-card-content>
        <div>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.dashboard.from' | translate }}</mat-label>
            <input matInput [matDatepicker]="fp" [(ngModel)]="from" (dateChange)="load()" /><mat-datepicker-toggle matSuffix [for]="fp"></mat-datepicker-toggle><mat-datepicker #fp></mat-datepicker></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.dashboard.to' | translate }}</mat-label>
            <input matInput [matDatepicker]="tp" [(ngModel)]="to" (dateChange)="load()" /><mat-datepicker-toggle matSuffix [for]="tp"></mat-datepicker-toggle><mat-datepicker #tp></mat-datepicker></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.department' | translate }}</mat-label>
            <mat-select [(value)]="department" (selectionChange)="load()"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let d of lookups.departments" [value]="d.value">{{ d.name }}</mat-option></mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.branch' | translate }}</mat-label>
            <mat-select [(value)]="branch" (selectionChange)="load()"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let b of lookups.branches" [value]="+b.value">{{ b.name }}</mat-option></mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.dashboard.opening' | translate }}</mat-label>
            <mat-select [(value)]="opening" (selectionChange)="load()"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let o of openings" [value]="o.id">{{ o.referenceNumber }} · {{ o.title }}</mat-option></mat-select></mat-form-field>
          <mat-form-field appearance="outline" *ngIf="access?.isHrAdmin"><mat-label>{{ 'recruitment.common.recruiter' | translate }}</mat-label>
            <mat-select [(value)]="recruiter" (selectionChange)="load()"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let r of lookups.recruiters" [value]="r.id">{{ r.name }}</mat-option></mat-select></mat-form-field>
        </div>
      </mat-card-content>
    </mat-card>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

    <ng-container *ngIf="d">
      <div class="rec-kpis">
        <a class="rec-kpi" *ngFor="let k of kpis" [ngClass]="k.tone" [class.rec-kpi--link]="k.route" [routerLink]="k.route ?? null" [queryParams]="k.query ?? null"
          [matTooltip]="k.hint ? (k.hint | translate) : ''">
          <mat-icon>{{ k.icon }}</mat-icon>
          <div><div class="rec-kpi-value">{{ k.value }}</div><div class="rec-kpi-label">{{ k.label | translate }}</div></div>
        </a>
      </div>

      <div class="rec-chart-grid">
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="ess-card-title"><mat-icon>stacked_bar_chart</mat-icon>{{ 'recruitment.dashboard.byStage' | translate }}</div>
            <apx-chart *ngIf="stageChart.series[0].data.length; else noData" [series]="stageChart.series" [chart]="stageChart.chart" [plotOptions]="stageChart.plotOptions"
              [xaxis]="stageChart.xaxis" [colors]="stageChart.colors" [dataLabels]="stageChart.dataLabels" [grid]="stageChart.grid" [tooltip]="stageChart.tooltip"></apx-chart>
          </mat-card-content>
        </mat-card>
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="ess-card-title"><mat-icon>trending_up</mat-icon>{{ 'recruitment.dashboard.hiresByMonth' | translate }}</div>
            <apx-chart [series]="hiresChart.series" [chart]="hiresChart.chart" [xaxis]="hiresChart.xaxis" [colors]="hiresChart.colors" [plotOptions]="hiresChart.plotOptions"
              [dataLabels]="hiresChart.dataLabels" [grid]="hiresChart.grid" [yaxis]="hiresChart.yaxis"></apx-chart>
          </mat-card-content>
        </mat-card>
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="ess-card-title"><mat-icon>donut_large</mat-icon>{{ 'recruitment.dashboard.offers' | translate }}</div>
            <apx-chart *ngIf="offersChart.series.length; else noData" [series]="offersChart.series" [labels]="offersChart.labels" [chart]="offersChart.chart"
              [colors]="offersChart.colors" [legend]="offersChart.legend" [dataLabels]="offersChart.dataLabels"></apx-chart>
          </mat-card-content>
        </mat-card>
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="ess-card-title"><mat-icon>event</mat-icon>{{ 'recruitment.dashboard.nextInterviews' | translate }}</div>
            <div class="text-muted" *ngIf="!d.nextInterviews.length">{{ 'recruitment.interviews.none' | translate }}</div>
            <div class="rec-next-interview" *ngFor="let i of d.nextInterviews">
              <span class="rec-next-date">{{ i.scheduledAt | localizedDate: 'dd/MM HH:mm' }}</span>
              <a [routerLink]="['/recruitment/applications', i.applicationId]" [queryParams]="{ tab: 'interviews' }">{{ i.candidateName }}</a>
              <span class="ess-sub">{{ i.jobTitle }} · {{ 'recruitment.enums.interviewType.' + i.type | translate }}</span>
            </div>
          </mat-card-content>
        </mat-card>
      </div>

      <mat-card class="cardWithShadow theme-card ess-card">
        <mat-card-content>
          <div class="ess-card-title"><mat-icon>timer</mat-icon>{{ 'recruitment.dashboard.sla' | translate }}</div>
          <div class="ess-table-wrap">
            <table class="rec-mini-table">
              <thead><tr><th>{{ 'recruitment.applications.stage' | translate }}</th><th class="ess-num">{{ 'recruitment.dashboard.target' | translate }}</th>
                <th class="ess-num">{{ 'recruitment.dashboard.avgDays' | translate }}</th><th>{{ 'recruitment.dashboard.withinTarget' | translate }}</th>
                <th class="ess-num">{{ 'recruitment.dashboard.breachingNow' | translate }}</th></tr></thead>
              <tbody><tr *ngFor="let s of d.sla">
                <td>{{ 'recruitment.stages.' + s.stage | translate }}</td><td class="ess-num">{{ s.targetDays }}</td>
                <td class="ess-num" [class.text-error]="s.averageDays > s.targetDays">{{ s.transitions ? (s.averageDays | number: '1.1-1') : '—' }}</td>
                <td><div class="rec-bar"><span [style.width.%]="s.withinTargetRate" [class.low]="s.withinTargetRate < 70"></span></div>
                  <small>{{ s.transitions ? (s.withinTargetRate | number: '1.0-0') + '%' : '—' }}</small></td>
                <td class="ess-num"><b [class.text-error]="s.breachingNow > 0">{{ s.breachingNow }}</b></td>
              </tr></tbody>
            </table>
          </div>
        </mat-card-content>
      </mat-card>

      <div class="rec-chart-grid">
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="ess-card-title"><mat-icon>share</mat-icon>{{ 'recruitment.dashboard.sources' | translate }}</div>
            <table class="rec-mini-table">
              <thead><tr><th>{{ 'recruitment.common.source' | translate }}</th><th class="ess-num">{{ 'recruitment.applications.title' | translate }}</th>
                <th class="ess-num">{{ 'recruitment.dashboard.shortlistRate' | translate }}</th><th class="ess-num">{{ 'recruitment.dashboard.hires' | translate }}</th>
                <th class="ess-num">{{ 'recruitment.dashboard.hireRate' | translate }}</th></tr></thead>
              <tbody><tr *ngFor="let s of d.sources">
                <td>{{ 'recruitment.enums.source.' + s.source | translate }}</td><td class="ess-num">{{ s.applications }}</td>
                <td class="ess-num">{{ s.shortlistRate | number: '1.0-1' }}%</td><td class="ess-num">{{ s.hires }}</td><td class="ess-num f-w-600">{{ s.hireRate | number: '1.0-1' }}%</td>
              </tr></tbody>
            </table>
          </mat-card-content>
        </mat-card>
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="rec-lines-head">
              <div class="ess-card-title"><mat-icon>apartment</mat-icon>{{ (byBranch ? 'recruitment.dashboard.byBranch' : 'recruitment.dashboard.byDepartment') | translate }}</div>
              <mat-button-toggle-group [value]="byBranch" (change)="byBranch = $event.value">
                <mat-button-toggle [value]="false">{{ 'recruitment.common.department' | translate }}</mat-button-toggle>
                <mat-button-toggle [value]="true">{{ 'recruitment.common.branch' | translate }}</mat-button-toggle>
              </mat-button-toggle-group>
            </div>
            <table class="rec-mini-table">
              <thead><tr><th></th><th class="ess-num">{{ 'recruitment.dashboard.openings' | translate }}</th><th class="ess-num">{{ 'recruitment.common.vacancies' | translate }}</th>
                <th class="ess-num">{{ 'recruitment.applications.title' | translate }}</th><th class="ess-num">{{ 'recruitment.dashboard.hires' | translate }}</th></tr></thead>
              <tbody><tr *ngFor="let g of (byBranch ? d.byBranch : d.byDepartment)">
                <td class="f-w-600">{{ g.key }}</td><td class="ess-num">{{ g.openings }}</td><td class="ess-num">{{ g.vacancies }}</td><td class="ess-num">{{ g.applications }}</td><td class="ess-num">{{ g.hires }}</td>
              </tr></tbody>
            </table>
          </mat-card-content>
        </mat-card>
      </div>

      <div class="ess-note rec-definitions"><mat-icon>functions</mat-icon>
        <div><b>{{ 'recruitment.dashboard.definitions' | translate }}</b>
          <ul><li>{{ 'recruitment.dashboard.def.timeToFill' | translate }}</li><li>{{ 'recruitment.dashboard.def.timeToHire' | translate }}</li>
            <li>{{ 'recruitment.dashboard.def.acceptance' | translate }}</li><li>{{ 'recruitment.dashboard.def.sla' | translate }}</li><li>{{ 'recruitment.dashboard.def.excluded' | translate }}</li></ul></div></div>

      <mat-card class="cardWithShadow theme-card ess-card">
        <mat-card-content>
          <div class="rec-lines-head rec-no-print">
            <div class="ess-card-title"><mat-icon>table_view</mat-icon>{{ 'recruitment.dashboard.reports' | translate }}</div>
            <div class="ess-actions">
              <mat-button-toggle-group [value]="kind" (change)="kind = $event.value; loadRows()" class="rec-wrap-toggle">
                <mat-button-toggle *ngFor="let k of kinds" [value]="k">{{ 'recruitment.dashboard.kinds.' + k | translate }}</mat-button-toggle>
              </mat-button-toggle-group>
            </div>
          </div>
          <ng-container *ngIf="rows">
            <div class="rec-lines-head"><span class="ess-sub">{{ 'recruitment.dashboard.rowsCount' | translate: { n: rows.rows.length } }}</span>
              <app-table-tools tableId="rec-report-table" [fileName]="'Recruitment-' + kind"></app-table-tools></div>
            <div class="ess-table-wrap">
              <table class="rec-mini-table" id="rec-report-table">
                <thead><tr><th *ngFor="let c of rows.columns">{{ 'recruitment.dashboard.cols.' + c | translate }}</th></tr></thead>
                <tbody><tr *ngFor="let r of rows.rows"><td *ngFor="let c of rows.columns">{{ cell(c, r[c]) }}</td></tr></tbody>
              </table>
            </div>
          </ng-container>
        </mat-card-content>
      </mat-card>
    </ng-container>
    <ng-template #noData><div class="ess-empty small"><mat-icon>insights</mat-icon><p>{{ 'recruitment.dashboard.noData' | translate }}</p></div></ng-template>`,
})
export class RecruitmentDashboardComponent implements OnInit {
  d?: RecruitmentDashboard;
  access?: RecAccess;
  lookups: RecLookups = { branches: [], departments: [], jobTitles: [], recruiters: [] };
  openings: OpeningListItem[] = [];
  from: Date = new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1);
  to: Date = new Date();
  department: string | null = null;
  branch: number | null = null;
  opening: number | null = null;
  recruiter: number | null = null;
  byBranch = false;
  loading = false;
  /** route / query: the list each number comes from (dashboard drill-down) */
  kpis: { icon: string; value: string; label: string; tone?: string; hint?: string; route?: string; query?: Record<string, any> }[] = [];
  kinds = ReportKinds;
  kind = 'openings';
  rows?: ReportRows;
  stageChart: any = { series: [{ data: [] }] };
  hiresChart: any = { series: [{ data: [] }] };
  offersChart: any = { series: [] };

  constructor(private http: HttpService, private alert: AlertService, private rec: RecruitmentAccessService, private translate: TranslateService) {}

  ngOnInit(): void {
    this.rec.access().subscribe((a) => (this.access = a));
    this.rec.lookups().subscribe((l) => (this.lookups = l));
    this.http.GET(RecruitmentController.getOpenings, [{ key: 'pageSize', value: 200 }]).subscribe((res) => (this.openings = res.data ?? []));
    this.load();
  }

  private params() {
    return [
      { key: 'from', value: apiDate(this.from) }, { key: 'to', value: apiDate(this.to) }, { key: 'departmentCode', value: this.department },
      { key: 'branchId', value: this.branch }, { key: 'jobOpeningId', value: this.opening }, { key: 'recruiterId', value: this.recruiter },
    ];
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.dashboard, this.params()).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.d = res.data;
      this.build();
      this.loadRows();
    });
  }

  loadRows(): void {
    this.http.GET(RecruitmentController.reportRows(this.kind), this.params()).subscribe((res) => (this.rows = res.isSuccess ? res.data : undefined));
  }

  cell(col: string, v: any): string {
    if (v == null || v === '') return '';
    if (['Status', 'Stage', 'Source', 'Type', 'Mode'].includes(col) && typeof v === 'string') {
      const key = col === 'Stage' ? 'recruitment.stages.' + v : col === 'Source' ? 'recruitment.enums.source.' + v : col === 'Type' ? 'recruitment.enums.interviewType.' + v
        : col === 'Mode' ? 'recruitment.enums.interviewMode.' + v : 'statuses.' + v;
      const t = this.translate.instant(key);
      return t === key ? v : t;
    }
    return typeof v === 'number' ? v.toLocaleString() : String(v);
  }

  private t(k: string): string { return this.translate.instant(k); }
  private n(v: number | undefined | null, suffix = ''): string { return v == null ? '—' : `${v.toLocaleString()}${suffix}`; }

  private build(): void {
    const d = this.d!;
    this.kpis = [
      { icon: 'work', value: this.n(d.openVacancies), label: 'recruitment.dashboard.kpi.openVacancies', hint: 'recruitment.dashboard.kpi.openVacanciesHint', route: '/recruitment/openings' },
      { icon: 'campaign', value: this.n(d.openOpenings), label: 'recruitment.dashboard.kpi.openOpenings', route: '/recruitment/openings' },
      { icon: 'pending_actions', value: this.n(d.pendingRequisitions), label: 'recruitment.dashboard.kpi.pendingRequisitions', tone: d.pendingRequisitions ? 'warn' : '', route: '/recruitment/requisitions', query: { tab: 'open' } },
      { icon: 'groups', value: this.n(d.activeApplications), label: 'recruitment.dashboard.kpi.activeApplications', route: '/recruitment/applications' },
      { icon: 'person_add', value: this.n(d.newApplications), label: 'recruitment.dashboard.kpi.newApplications', route: '/recruitment/applications' },
      { icon: 'event', value: this.n(d.upcomingInterviews), label: 'recruitment.dashboard.kpi.upcomingInterviews', route: '/recruitment/applications' },
      { icon: 'description', value: this.n(d.offersPending), label: 'recruitment.dashboard.kpi.offersPending', route: '/recruitment/applications' },
      { icon: 'verified', value: this.n(d.hires), label: 'recruitment.dashboard.kpi.hires', tone: 'good', route: '/recruitment/applications' },
      { icon: 'handshake', value: this.n(d.offerAcceptanceRate, '%'), label: 'recruitment.dashboard.kpi.acceptance', hint: 'recruitment.dashboard.def.acceptance' },
      { icon: 'hourglass_bottom', value: this.n(d.avgTimeToFillDays), label: 'recruitment.dashboard.kpi.timeToFill', hint: 'recruitment.dashboard.def.timeToFill' },
      { icon: 'timer', value: this.n(d.avgTimeToHireDays), label: 'recruitment.dashboard.kpi.timeToHire', hint: 'recruitment.dashboard.def.timeToHire' },
      { icon: 'how_to_reg', value: this.n(d.onboardingProgress, '%'), label: 'recruitment.dashboard.kpi.onboarding', tone: d.onboardingOverdueTasks ? 'warn' : '', route: '/recruitment/onboarding' },
    ];
    if (d.integrationFailures) this.kpis.push({ icon: 'sync_problem', value: this.n(d.integrationFailures), label: 'recruitment.dashboard.kpi.integrationFailures', tone: 'bad' });

    const base = { fontFamily: 'inherit', foreColor: CHART_UI.text, toolbar: { show: false }, animations: { enabled: false } };
    this.stageChart = {
      series: [{ name: this.t('recruitment.applications.title'), data: d.applicantsByStage.map((x) => x.count) }],
      chart: { ...base, type: 'bar', height: Math.max(220, 34 * d.applicantsByStage.length) },
      plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '60%', distributed: true } },
      xaxis: { categories: d.applicantsByStage.map((x) => this.t('recruitment.stages.' + x.key)) },
      colors: COLORS, dataLabels: { enabled: true }, grid: { borderColor: CHART_UI.grid }, tooltip: { theme: 'light' },
    };
    this.hiresChart = {
      series: [{ name: this.t('recruitment.dashboard.hires'), data: d.hiresByMonth.map((x) => x.count) }],
      chart: { ...base, type: 'bar', height: 260 },
      plotOptions: { bar: { columnWidth: '45%', borderRadius: 4 } },
      xaxis: { categories: d.hiresByMonth.map((x) => x.key) }, yaxis: { forceNiceScale: true, labels: { formatter: (v: number) => Math.round(v).toString() } },
      colors: [BRAND_COLORS.secondary.dark], dataLabels: { enabled: false }, grid: { borderColor: CHART_UI.grid },
    };
    this.offersChart = {
      series: d.offersByStatus.map((x) => x.count), labels: d.offersByStatus.map((x) => this.t('statuses.' + x.key)),
      chart: { ...base, type: 'donut', height: 260 }, colors: COLORS, legend: { position: 'bottom' }, dataLabels: { enabled: true },
    };
  }

  print(): void { window.print(); }
}
