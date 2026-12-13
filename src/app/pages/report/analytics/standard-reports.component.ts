import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { DepartmentController } from 'src/base/APIs/OrganizationController';
import { ReportsController } from 'src/base/APIs/ReportsController';
import { HttpService } from 'src/base/services/http.service';
import { listOf } from '../../performance/performance.models';
import {
  BANDS, CountRow, Headcount, LearningTalent, MonthPoint, Nitaqat, NitaqatBand, Payroll, Turnover, bandTone, countryName, ymdToday,
} from './reports.models';
import { RepSeries } from './rep-chart.component';

/** shared helpers of the standard report pages */
abstract class ReportPage {
  loading = false;
  constructor(protected http: HttpService, protected tr: TranslateService) {}

  get lang(): string {
    return this.tr.currentLang || 'ar';
  }

  /** "2026-03" -> short month name in the current language */
  month(m: string): string {
    const [y, mo] = m.split('-').map(Number);
    try {
      return new Date(y, mo - 1, 1).toLocaleDateString(this.lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { month: 'short', year: '2-digit' });
    } catch {
      return m;
    }
  }

  months(points: MonthPoint[]): string[] {
    return points.map((p) => this.month(p.month));
  }

  /** label of a count row: '-' = unspecified, a translation prefix for coded values */
  label(key: string, prefix?: string): string {
    if (!key || key === '-') return this.tr.instant('rep.unspecified');
    if (!prefix) return key;
    const k = `${prefix}.${key}`;
    const t = this.tr.instant(k);
    return t === k ? key : t;
  }

  nat(code: string): string {
    return code === '-' ? this.tr.instant('rep.unspecified') : countryName(code, this.lang);
  }

  top(rows: CountRow[], n = 8, labelOf: (k: string) => string = (k) => this.label(k)): { labels: string[]; series: RepSeries[] } {
    const head = rows.slice(0, n);
    const rest = rows.slice(n).reduce((s, r) => s + r.count, 0);
    const labels = head.map((r) => labelOf(r.key));
    const data = head.map((r) => r.count);
    if (rest > 0) {
      labels.push(this.tr.instant('rep.other'));
      data.push(rest);
    }
    return { labels, series: [{ name: this.tr.instant('rep.employees'), data }] };
  }
}

// ======================================================================= headcount (overview)

/** /reports/overview — workforce snapshot: headcount, Saudization, gender, age, service, contracts, 12-month trend. */
@Component({
  selector: 'app-rep-overview',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rep-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'rep.asOf' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="date" [max]="today" (change)="load()" dir="ltr" />
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-stroked-button routerLink="/reports/builder"><mat-icon>tune</mat-icon>{{ 'rep.customReport' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="d">
          <div class="notice" *ngIf="d.missingNationality || d.inactiveWithoutExitDate">
            <mat-icon>info</mat-icon>
            <div>
              <span *ngIf="d.missingNationality">{{ 'rep.missingNationality' | translate: { n: d.missingNationality } }}</span>
              <a routerLink="/reports/workforce" *ngIf="d.missingNationality">{{ 'rep.completeData' | translate }}</a>
              <div *ngIf="d.inactiveWithoutExitDate">{{ 'rep.inactiveNoDate' | translate: { n: d.inactiveWithoutExitDate } }}</div>
            </div>
          </div>
          <div class="rep-tiles">
            <div class="rep-tile"><span class="v">{{ d.total | number }}</span><span class="l">{{ 'rep.headcount' | translate }}</span></div>
            <div class="rep-tile t-ok">
              <span class="v">{{ d.saudi | number }}</span><span class="l">{{ 'rep.saudis' | translate }}</span>
              <span class="s" dir="ltr">{{ pct(d.saudi, d.total) }}%</span>
            </div>
            <div class="rep-tile t-info"><span class="v">{{ d.nonSaudi | number }}</span><span class="l">{{ 'rep.nonSaudis' | translate }}</span></div>
            <div class="rep-tile">
              <span class="v sm">{{ d.male }} / {{ d.female }}</span><span class="l">{{ 'rep.maleFemale' | translate }}</span>
            </div>
            <div class="rep-tile"><span class="v">{{ d.averageAge | number: '1.0-1' }}</span><span class="l">{{ 'rep.avgAge' | translate }}</span></div>
            <div class="rep-tile"><span class="v">{{ d.averageService | number: '1.0-1' }}</span><span class="l">{{ 'rep.avgService' | translate }}</span></div>
            <div class="rep-tile t-ok"><span class="v">{{ d.hiresLast12 }}</span><span class="l">{{ 'rep.hires12' | translate }}</span></div>
            <div class="rep-tile t-bad"><span class="v">{{ d.exitsLast12 }}</span><span class="l">{{ 'rep.exits12' | translate }}</span></div>
          </div>
          <div class="rep-grid">
            <div class="rep-panel wide">
              <div class="p-head"><span class="p-title">{{ 'rep.headcountTrend' | translate }}</span></div>
              <app-rep-chart type="line" [labels]="months(d.trend)" [series]="trendSeries" [height]="240"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byDepartment' | translate }}</span></div>
              <app-rep-chart type="hbar" [labels]="dept.labels" [series]="dept.series"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byNationality' | translate }}</span></div>
              <app-rep-chart type="donut" [labels]="natChart.labels" [series]="natChart.series"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byAge' | translate }}</span></div>
              <app-rep-chart type="bar" [labels]="age.labels" [series]="age.series" [height]="240"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byService' | translate }}</span><span class="p-hint">{{ 'rep.years' | translate }}</span></div>
              <app-rep-chart type="bar" [labels]="service.labels" [series]="service.series" [height]="240"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byContract' | translate }}</span></div>
              <app-rep-chart type="donut" [labels]="contract.labels" [series]="contract.series" [height]="240"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byGender' | translate }}</span></div>
              <app-rep-chart type="donut" [labels]="gender.labels" [series]="gender.series" [height]="240"></app-rep-chart>
            </div>
          </div>
          <div class="rep-panel">
            <div class="p-head">
              <span class="p-title">{{ 'rep.departmentsTable' | translate }}</span><span class="spacer"></span>
              <app-table-tools tableId="rep-dept" [fileName]="'rep.headcount' | translate"></app-table-tools>
            </div>
            <div class="table-wrap">
              <table class="rep-table" id="rep-dept">
                <thead><tr><th>{{ 'rep.department' | translate }}</th><th class="num">{{ 'rep.employees' | translate }}</th><th>%</th></tr></thead>
                <tbody>
                  <tr *ngFor="let r of d.byDepartment">
                    <td>{{ label(r.key) }}</td><td class="num">{{ r.count }}</td>
                    <td><div class="bar-cell"><span class="bar"><span class="fill" [style.width.%]="r.percent"></span></span><span class="pct" dir="ltr">{{ r.percent }}%</span></div></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepOverviewComponent extends ReportPage implements OnInit {
  d: Headcount | null = null;
  today = ymdToday();
  date = this.today;
  trendSeries: RepSeries[] = [];
  dept = this.top([]);
  natChart = this.top([]);
  age = this.top([]);
  service = this.top([]);
  contract = this.top([]);
  gender = this.top([]);

  constructor(http: HttpService, tr: TranslateService) {
    super(http, tr);
  }

  ngOnInit(): void {
    this.load();
  }

  pct(a: number, b: number): string {
    return b ? ((a * 100) / b).toFixed(1) : '0';
  }

  load(): void {
    this.loading = true;
    this.http.GET(ReportsController.headcount, [{ key: 'date', value: this.date }]).subscribe((res) => {
      this.loading = false;
      if (!res?.isSuccess) return;
      const d: Headcount = res.data;
      this.d = d;
      this.trendSeries = [{ name: this.tr.instant('rep.headcount'), data: d.trend.map((p) => p.value) }];
      this.dept = this.top(d.byDepartment, 12);
      this.natChart = this.top(d.byNationality, 6, (k) => this.nat(k));
      const ageOrder = ['<25', '25-34', '35-44', '45-54', '55+', '-'];
      const svcOrder = ['<1', '1-3', '3-5', '5-10', '10+'];
      const ordered = (rows: CountRow[], order: string[]) => order.map((k) => rows.find((r) => r.key === k)).filter((r): r is CountRow => !!r);
      this.age = this.top(ordered(d.byAge, ageOrder), 10);
      this.service = this.top(ordered(d.byService, svcOrder), 10);
      this.contract = this.top(d.byContract, 6, (k) => this.label(k, 'rep.contractKind'));
      this.gender = {
        labels: [this.tr.instant('genders.male'), this.tr.instant('genders.female')],
        series: [{ name: this.tr.instant('rep.employees'), data: [d.male, d.female] }],
      };
    });
  }
}

// ======================================================================= turnover

/** /reports/turnover — hires and separations per month, turnover rates, by department and reason. */
@Component({
  selector: 'app-rep-turnover',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rep-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'rep.from' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="from" dir="ltr" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'rep.to' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="to" dir="ltr" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'rep.department' | translate }}</mat-label>
            <mat-select [(ngModel)]="department">
              <mat-option [value]="''">{{ 'rep.allDepartments' | translate }}</mat-option>
              <mat-option *ngFor="let x of departments" [value]="x.code">{{ x.name }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-button-toggle-group [value]="preset" (change)="setPreset($event.value)">
            <mat-button-toggle value="12m">{{ 'rep.last12' | translate }}</mat-button-toggle>
            <mat-button-toggle value="ytd">{{ 'rep.ytd' | translate }}</mat-button-toggle>
            <mat-button-toggle value="ly">{{ 'rep.lastYear' | translate }}</mat-button-toggle>
          </mat-button-toggle-group>
          <button mat-flat-button color="primary" (click)="load()"><mat-icon>refresh</mat-icon>{{ 'rep.show' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="d">
          <div class="rep-tiles">
            <div class="rep-tile t-bad">
              <span class="v" dir="ltr">{{ d.rate | number: '1.0-1' }}%</span><span class="l">{{ 'rep.turnoverRate' | translate }}</span>
              <span class="s">{{ 'rep.annualized' | translate }}: <span dir="ltr">{{ d.annualizedRate | number: '1.0-1' }}%</span></span>
            </div>
            <div class="rep-tile t-warn"><span class="v" dir="ltr">{{ d.voluntaryRate | number: '1.0-1' }}%</span><span class="l">{{ 'rep.voluntaryRate' | translate }}</span></div>
            <div class="rep-tile"><span class="v">{{ d.averageHeadcount | number: '1.0-1' }}</span><span class="l">{{ 'rep.avgHeadcount' | translate }}</span></div>
            <div class="rep-tile t-ok"><span class="v">{{ d.hires }}</span><span class="l">{{ 'rep.hires' | translate }}</span></div>
            <div class="rep-tile t-bad">
              <span class="v">{{ d.exits }}</span><span class="l">{{ 'rep.exits' | translate }}</span>
              <span class="s">{{ 'rep.kind.Voluntary' | translate }} {{ d.voluntary }} · {{ 'rep.kind.Involuntary' | translate }} {{ d.involuntary }}</span>
            </div>
            <div class="rep-tile t-warn">
              <span class="v">{{ d.earlyExits }}</span><span class="l">{{ 'rep.earlyExits' | translate }}</span>
              <span class="s">{{ 'rep.avgServiceLeavers' | translate }}: {{ d.averageServiceOfLeavers | number: '1.0-1' }}</span>
            </div>
            <div class="rep-tile t-info">
              <span class="v sm" dir="ltr">{{ d.saudiRate | number: '1.0-1' }}% / {{ d.nonSaudiRate | number: '1.0-1' }}%</span>
              <span class="l">{{ 'rep.saudiVsNon' | translate }}</span>
            </div>
          </div>
          <div class="rep-grid">
            <div class="rep-panel wide">
              <div class="p-head"><span class="p-title">{{ 'rep.monthlyMovement' | translate }}</span><span class="p-hint">{{ 'rep.rateHint' | translate }}</span></div>
              <app-rep-chart type="combo" [labels]="labels" [series]="monthly" [height]="300"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.separationKinds' | translate }}</span></div>
              <app-rep-chart type="stacked" [labels]="labels" [series]="kinds" [height]="260"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byReason' | translate }}</span></div>
              <app-rep-chart type="donut" [labels]="reasons.labels" [series]="reasons.series" [height]="260"></app-rep-chart>
            </div>
          </div>
          <div class="rep-panel">
            <div class="p-head">
              <span class="p-title">{{ 'rep.byDepartment' | translate }}</span><span class="spacer"></span>
              <app-table-tools tableId="rep-turn-dept" [fileName]="'rep.turnover' | translate"></app-table-tools>
            </div>
            <div class="table-wrap">
              <table class="rep-table" id="rep-turn-dept">
                <thead>
                  <tr>
                    <th>{{ 'rep.department' | translate }}</th><th class="num">{{ 'rep.avgHeadcount' | translate }}</th>
                    <th class="num">{{ 'rep.hires' | translate }}</th><th class="num">{{ 'rep.exits' | translate }}</th>
                    <th class="num">{{ 'rep.kind.Voluntary' | translate }}</th><th class="num">{{ 'rep.turnoverRate' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let r of d.departments">
                    <td>{{ label(r.department) }}</td><td class="num">{{ r.averageHeadcount | number: '1.0-1' }}</td><td class="num">{{ r.hires }}</td>
                    <td class="num">{{ r.exits }}</td><td class="num">{{ r.voluntary }}</td>
                    <td class="num"><span class="pst" [ngClass]="r.rate > d.rate ? 'bad' : 'ok'" dir="ltr">{{ r.rate | number: '1.0-1' }}%</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="rep-panel" style="margin-top: 14px">
            <div class="p-head">
              <span class="p-title">{{ 'rep.monthlyTable' | translate }}</span><span class="spacer"></span>
              <app-table-tools tableId="rep-turn-month" [fileName]="'rep.turnover' | translate"></app-table-tools>
            </div>
            <div class="table-wrap">
              <table class="rep-table" id="rep-turn-month">
                <thead>
                  <tr>
                    <th>{{ 'rep.month' | translate }}</th><th class="num">{{ 'rep.opening' | translate }}</th><th class="num">{{ 'rep.closing' | translate }}</th>
                    <th class="num">{{ 'rep.hires' | translate }}</th><th class="num">{{ 'rep.exits' | translate }}</th>
                    <th class="num">{{ 'rep.kind.Voluntary' | translate }}</th><th class="num">{{ 'rep.kind.Involuntary' | translate }}</th>
                    <th class="num">{{ 'rep.turnoverRate' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let m of d.months">
                    <td>{{ month(m.month) }}</td><td class="num">{{ m.opening }}</td><td class="num">{{ m.closing }}</td><td class="num">{{ m.hires }}</td>
                    <td class="num">{{ m.exits }}</td><td class="num">{{ m.voluntary }}</td><td class="num">{{ m.involuntary }}</td>
                    <td class="num" dir="ltr">{{ m.rate | number: '1.0-1' }}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepTurnoverComponent extends ReportPage implements OnInit {
  d: Turnover | null = null;
  from = '';
  to = '';
  department = '';
  preset = '12m';
  departments: any[] = [];
  labels: string[] = [];
  monthly: RepSeries[] = [];
  kinds: RepSeries[] = [];
  reasons = this.top([]);

  constructor(http: HttpService, tr: TranslateService) {
    super(http, tr);
  }

  ngOnInit(): void {
    this.http.GET(DepartmentController.getall).subscribe((r) => (this.departments = listOf<any>(r).filter((d) => d.isActive !== false)));
    this.setPreset('12m');
  }

  setPreset(p: string): void {
    this.preset = p;
    const now = new Date();
    const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (p === 'ytd') {
      this.from = `${now.getFullYear()}-01-01`;
      this.to = ymd(now);
    } else if (p === 'ly') {
      this.from = `${now.getFullYear() - 1}-01-01`;
      this.to = `${now.getFullYear() - 1}-12-31`;
    } else {
      this.from = ymd(new Date(now.getFullYear(), now.getMonth() - 11, 1));
      this.to = ymd(now);
    }
    this.load();
  }

  load(): void {
    this.loading = true;
    const q = [
      { key: 'from', value: this.from },
      { key: 'to', value: this.to },
      { key: 'department', value: this.department },
    ];
    this.http.GET(ReportsController.turnover, q).subscribe((res) => {
      this.loading = false;
      if (!res?.isSuccess) return;
      const d: Turnover = res.data;
      this.d = d;
      this.labels = d.months.map((m) => this.month(m.month));
      this.monthly = [
        { name: this.tr.instant('rep.hires'), data: d.months.map((m) => m.hires), type: 'column' },
        { name: this.tr.instant('rep.exits'), data: d.months.map((m) => m.exits), type: 'column' },
        { name: this.tr.instant('rep.turnoverRate'), data: d.months.map((m) => m.rate), type: 'line' },
      ];
      this.kinds = [
        { name: this.tr.instant('rep.kind.Voluntary'), data: d.months.map((m) => m.voluntary) },
        { name: this.tr.instant('rep.kind.Involuntary'), data: d.months.map((m) => m.involuntary) },
        { name: this.tr.instant('rep.kind.Other'), data: d.months.map((m) => m.exits - m.voluntary - m.involuntary) },
      ];
      this.reasons = this.top(d.reasons, 6, (k) => this.label(k, 'rep.reason'));
    });
  }
}

// ======================================================================= Nitaqat

/** /reports/nitaqat — Saudization ratio with the company's Qiwa band limits, what it takes to move up, the Saudis and their weight. */
@Component({
  selector: 'app-rep-nitaqat',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rep-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'rep.asOf' | translate }}</mat-label>
            <input matInput type="date" [(ngModel)]="date" [max]="today" (change)="load()" dir="ltr" />
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-stroked-button routerLink="/reports/workforce"><mat-icon>badge</mat-icon>{{ 'rep.workforceData' | translate }}</button>
          <button mat-stroked-button routerLink="/settings/company"><mat-icon>settings</mat-icon>{{ 'rep.nitaqatSettings' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="d">
          <div class="notice" *ngIf="d.band === 'NotSet'">
            <mat-icon>warning</mat-icon>
            <div>{{ 'rep.bandsNotSet' | translate }} <a routerLink="/settings/company">{{ 'rep.openSettings' | translate }}</a></div>
          </div>
          <div class="notice" *ngIf="d.missingNationality">
            <mat-icon>info</mat-icon>
            <div>{{ 'rep.missingNationalityNitaqat' | translate: { n: d.missingNationality } }} <a routerLink="/reports/workforce">{{ 'rep.completeData' | translate }}</a></div>
          </div>
          <div class="band-card" [ngClass]="tone(d.band)">
            <div>
              <div class="muted">{{ 'rep.saudizationRatio' | translate }}</div>
              <div class="ratio" dir="ltr">{{ d.ratio | number: '1.0-2' }}%</div>
              <div class="band-name"><span class="pst" [ngClass]="tone(d.band)">{{ 'rep.band.' + d.band | translate }}</span></div>
              <div class="muted" style="margin-top: 6px">
                {{ 'rep.weightedSaudis' | translate }}: <b>{{ d.saudiWeighted | number: '1.0-1' }}</b> · {{ 'rep.nonSaudis' | translate }}: <b>{{ d.nonSaudi }}</b>
              </div>
            </div>
            <div>
              <div class="ladder" *ngIf="d.band !== 'NotSet'">
                <span *ngFor="let s of segments" class="seg" [ngClass]="s.cls" [style.left.%]="s.from" [style.width.%]="s.to - s.from"></span>
                <span *ngFor="let t of ticks" class="tick" [style.left.%]="t">{{ t }}%</span>
                <span class="me" [style.left.%]="min(d.ratio, 100)">{{ 'rep.you' | translate }}</span>
              </div>
              <div class="next-step" *ngIf="d.nextBand && d.saudisToNextBand != null">
                {{ 'rep.toReach' | translate: { band: ('rep.band.' + d.nextBand | translate), ratio: d.nextBandRatio } }}
                <b>{{ d.saudisToNextBand }}</b> {{ 'rep.saudisMore' | translate }}
              </div>
              <div class="next-step" *ngIf="!d.nextBand && d.band !== 'NotSet'">{{ 'rep.topBand' | translate }}</div>
              <div class="muted" *ngIf="d.marginSaudis != null" style="margin-top: 4px">{{ 'rep.margin' | translate: { n: d.marginSaudis } }}</div>
            </div>
          </div>
          <div class="rep-tiles">
            <div class="rep-tile"><span class="v">{{ d.employees }}</span><span class="l">{{ 'rep.headcount' | translate }}</span></div>
            <div class="rep-tile t-ok"><span class="v">{{ d.saudiHeads }}</span><span class="l">{{ 'rep.saudis' | translate }}</span></div>
            <div class="rep-tile t-warn"><span class="v">{{ d.lowSalarySaudis }}</span><span class="l">{{ 'rep.lowSalarySaudis' | translate }}</span></div>
            <div class="rep-tile t-info"><span class="v">{{ d.disabledSaudis }}</span><span class="l">{{ 'rep.disabledSaudis' | translate }}</span></div>
          </div>
          <div class="rep-grid">
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.ratioTrend' | translate }}</span></div>
              <app-rep-chart type="line" [labels]="months(d.trend)" [series]="trend" suffix="%" [height]="240"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.ratioByDepartment' | translate }}</span></div>
              <div class="table-wrap">
                <table class="rep-table">
                  <thead><tr><th>{{ 'rep.department' | translate }}</th><th class="num">{{ 'rep.employees' | translate }}</th><th>{{ 'rep.saudizationRatio' | translate }}</th></tr></thead>
                  <tbody>
                    <tr *ngFor="let r of d.byDepartment">
                      <td>{{ label(r.key) }}</td><td class="num">{{ r.count }}</td>
                      <td><div class="bar-cell"><span class="bar"><span class="fill" [style.width.%]="r.percent"></span></span><span class="pct" dir="ltr">{{ r.percent }}%</span></div></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div class="rep-panel">
            <div class="p-head">
              <span class="p-title">{{ 'rep.saudiList' | translate }}</span><span class="p-hint">{{ 'rep.saudiListHint' | translate }}</span><span class="spacer"></span>
              <app-table-tools tableId="rep-saudis" [fileName]="'rep.nitaqat' | translate"></app-table-tools>
            </div>
            <div class="table-wrap tall">
              <table class="rep-table" id="rep-saudis">
                <thead>
                  <tr>
                    <th>{{ 'rep.code' | translate }}</th><th>{{ 'rep.name' | translate }}</th><th>{{ 'rep.department' | translate }}</th>
                    <th class="num">{{ 'rep.totalSalary' | translate }}</th><th class="num">{{ 'rep.weight' | translate }}</th><th>{{ 'rep.rule' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let e of d.saudis">
                    <td>{{ e.code }}</td><td>{{ e.name }}</td><td>{{ e.department || '—' }}</td>
                    <td class="num">{{ e.totalSalary | number: '1.0-0' }}</td><td class="num">{{ e.weight }}</td>
                    <td><span class="pst" [ngClass]="ruleTone(e.rule)">{{ 'rep.rules.' + e.rule | translate }}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepNitaqatComponent extends ReportPage implements OnInit {
  d: Nitaqat | null = null;
  today = ymdToday();
  date = this.today;
  trend: RepSeries[] = [];
  segments: { cls: string; from: number; to: number }[] = [];
  ticks: number[] = [];
  tone = bandTone;
  min = Math.min;

  constructor(http: HttpService, tr: TranslateService) {
    super(http, tr);
  }

  ngOnInit(): void {
    this.load();
  }

  ruleTone(r: string): string {
    return r === 'Full' ? 'ok' : r === 'Disabled' ? 'info' : r === 'LowSalaryHalf' ? 'warn' : 'bad';
  }

  load(): void {
    this.loading = true;
    this.http.GET(ReportsController.nitaqat, [{ key: 'date', value: this.date }]).subscribe((res) => {
      this.loading = false;
      if (!res?.isSuccess) return;
      const d: Nitaqat = res.data;
      this.d = d;
      this.trend = [{ name: this.tr.instant('rep.saudizationRatio'), data: d.trend.map((p) => p.value) }];
      // the band ladder 0..100 from the company's limits
      const cls: Record<string, string> = { Red: 'red', LowGreen: 'g1', MidGreen: 'g2', HighGreen: 'g3', Platinum: 'plat' };
      const limits = (BANDS.filter((b) => b !== 'Red') as NitaqatBand[])
        .map((b) => ({ band: b, at: d.thresholds[b] ?? 0 }))
        .filter((x) => x.at > 0)
        .sort((a, b) => a.at - b.at);
      const segs = [{ cls: 'red', from: 0, to: limits[0]?.at ?? 100 }];
      limits.forEach((l, i) => segs.push({ cls: cls[l.band], from: l.at, to: limits[i + 1]?.at ?? 100 }));
      this.segments = segs;
      this.ticks = limits.map((l) => l.at);
    });
  }
}

// ======================================================================= payroll

/** /reports/payroll — salary structure of the current contracts: by department, salary code, nationality, gender and band. */
@Component({
  selector: 'app-rep-payroll',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rep-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-md">
            <mat-label>{{ 'rep.department' | translate }}</mat-label>
            <mat-select [(ngModel)]="department" (selectionChange)="load()">
              <mat-option [value]="''">{{ 'rep.allDepartments' | translate }}</mat-option>
              <mat-option *ngFor="let x of departments" [value]="x.code">{{ x.name }}</mat-option>
            </mat-select>
          </mat-form-field>
          <span class="muted-text small">{{ 'rep.payrollHint' | translate }}</span>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="d">
          <div class="notice" *ngIf="d.withoutSalary">
            <mat-icon>info</mat-icon><div>{{ 'rep.withoutSalary' | translate: { n: d.withoutSalary } }}</div>
          </div>
          <div class="rep-tiles">
            <div class="rep-tile"><span class="v">{{ d.total | number: '1.0-0' }}</span><span class="l">{{ 'rep.monthlyTotal' | translate }}</span></div>
            <div class="rep-tile"><span class="v">{{ d.totalBasic | number: '1.0-0' }}</span><span class="l">{{ 'rep.totalBasic' | translate }}</span></div>
            <div class="rep-tile t-info"><span class="v">{{ d.average | number: '1.0-0' }}</span><span class="l">{{ 'rep.avgSalary' | translate }}</span></div>
            <div class="rep-tile t-ok"><span class="v">{{ d.averageSaudi | number: '1.0-0' }}</span><span class="l">{{ 'rep.avgSaudi' | translate }}</span></div>
            <div class="rep-tile t-warn"><span class="v">{{ d.averageNonSaudi | number: '1.0-0' }}</span><span class="l">{{ 'rep.avgNonSaudi' | translate }}</span></div>
            <div class="rep-tile">
              <span class="v sm">{{ d.averageMale | number: '1.0-0' }} / {{ d.averageFemale | number: '1.0-0' }}</span><span class="l">{{ 'rep.avgMaleFemale' | translate }}</span>
            </div>
          </div>
          <div class="rep-grid">
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.byCode' | translate }}</span></div>
              <app-rep-chart type="donut" [labels]="d.codes" [series]="codeSeries"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.salaryBands' | translate }}</span></div>
              <app-rep-chart type="bar" [labels]="bandLabels" [series]="bandSeries"></app-rep-chart>
            </div>
            <div class="rep-panel wide">
              <div class="p-head"><span class="p-title">{{ 'rep.costByDepartment' | translate }}</span></div>
              <app-rep-chart type="hbar" [labels]="deptLabels" [series]="deptSeries"></app-rep-chart>
            </div>
          </div>
          <div class="rep-panel">
            <div class="p-head">
              <span class="p-title">{{ 'rep.departmentsTable' | translate }}</span><span class="spacer"></span>
              <app-table-tools tableId="rep-pay" [fileName]="'rep.payroll' | translate"></app-table-tools>
            </div>
            <div class="table-wrap">
              <table class="rep-table" id="rep-pay">
                <thead>
                  <tr>
                    <th>{{ 'rep.department' | translate }}</th><th class="num">{{ 'rep.employees' | translate }}</th>
                    <th class="num" *ngFor="let c of d.codes">{{ c }}</th>
                    <th class="num">{{ 'rep.total' | translate }}</th><th class="num">{{ 'rep.avgSalary' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let r of d.departments">
                    <td>{{ label(r.department) }}</td><td class="num">{{ r.employees }}</td>
                    <td class="num" *ngFor="let c of d.codes">{{ r.lines[c] || 0 | number: '1.0-0' }}</td>
                    <td class="num">{{ r.total | number: '1.0-0' }}</td><td class="num">{{ r.average | number: '1.0-0' }}</td>
                  </tr>
                  <tr class="total">
                    <td>{{ 'rep.total' | translate }}</td><td class="num">{{ d.employees - d.withoutSalary }}</td>
                    <td class="num" *ngFor="let c of d.codes">{{ d.byCode[c] | number: '1.0-0' }}</td>
                    <td class="num">{{ d.total | number: '1.0-0' }}</td><td class="num">{{ d.average | number: '1.0-0' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepPayrollComponent extends ReportPage implements OnInit {
  d: Payroll | null = null;
  department = '';
  departments: any[] = [];
  codeSeries: RepSeries[] = [];
  bandLabels: string[] = [];
  bandSeries: RepSeries[] = [];
  deptLabels: string[] = [];
  deptSeries: RepSeries[] = [];

  constructor(http: HttpService, tr: TranslateService) {
    super(http, tr);
  }

  ngOnInit(): void {
    this.http.GET(DepartmentController.getall).subscribe((r) => (this.departments = listOf<any>(r).filter((d) => d.isActive !== false)));
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(ReportsController.payroll, [{ key: 'department', value: this.department }]).subscribe((res) => {
      this.loading = false;
      if (!res?.isSuccess) return;
      const d: Payroll = res.data;
      this.d = d;
      this.codeSeries = [{ name: this.tr.instant('rep.total'), data: d.codes.map((c) => d.byCode[c] ?? 0) }];
      this.bandLabels = d.bands.map((b) => b.key);
      this.bandSeries = [{ name: this.tr.instant('rep.employees'), data: d.bands.map((b) => b.count) }];
      const top = d.departments.slice(0, 15);
      this.deptLabels = top.map((x) => this.label(x.department));
      this.deptSeries = [
        { name: this.tr.instant('rep.totalBasic'), data: top.map((x) => x.basic) },
        { name: this.tr.instant('rep.allowances'), data: top.map((x) => x.total - x.basic) },
      ];
    });
  }
}

// ======================================================================= learning and talent

/** /reports/learning-talent — training hours and coverage, mandatory compliance, 9-box, key talent, succession and internal moves. */
@Component({
  selector: 'app-rep-learning-talent',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rep-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-sm">
            <mat-label>{{ 'rep.year' | translate }}</mat-label>
            <mat-select [(ngModel)]="year" (selectionChange)="load()">
              <mat-option *ngFor="let y of years" [value]="y">{{ y }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="d">
          <div class="rep-tiles">
            <div class="rep-tile"><span class="v">{{ d.trainingHours | number: '1.0-0' }}</span><span class="l">{{ 'rep.trainingHours' | translate }}</span></div>
            <div class="rep-tile t-info"><span class="v">{{ d.hoursPerEmployee | number: '1.0-1' }}</span><span class="l">{{ 'rep.hoursPerEmployee' | translate }}</span></div>
            <div class="rep-tile t-ok">
              <span class="v">{{ d.trainedEmployees }}</span><span class="l">{{ 'rep.trainedEmployees' | translate }}</span>
              <span class="s" dir="ltr">{{ d.trainedPercent }}%</span>
            </div>
            <div class="rep-tile" [ngClass]="d.mandatoryCompliance >= 90 ? 't-ok' : 't-warn'">
              <span class="v" dir="ltr">{{ d.mandatoryCompliance }}%</span><span class="l">{{ 'rep.mandatoryCompliance' | translate }}</span>
              <span class="s">{{ 'rep.assignments' | translate: { n: d.mandatoryAssignments } }}</span>
            </div>
            <div class="rep-tile"><span class="v">{{ d.keyTalents }}</span><span class="l">{{ 'rep.keyTalents' | translate }}</span></div>
            <div class="rep-tile t-bad"><span class="v">{{ d.keyTalentsAtRisk }}</span><span class="l">{{ 'rep.keyAtRisk' | translate }}</span></div>
            <div class="rep-tile" [ngClass]="d.successionCoverage >= 80 ? 't-ok' : 't-warn'">
              <span class="v" dir="ltr">{{ d.successionCoverage }}%</span><span class="l">{{ 'rep.successionCoverage' | translate }}</span>
              <span class="s">{{ 'rep.criticalPositions' | translate: { n: d.criticalPositions } }}</span>
            </div>
            <div class="rep-tile t-info"><span class="v">{{ d.internalMoves }}</span><span class="l">{{ 'rep.internalMoves' | translate }}</span></div>
          </div>
          <div class="rep-grid">
            <div class="rep-panel">
              <div class="p-head"><span class="p-title">{{ 'rep.hoursTrend' | translate }}</span></div>
              <app-rep-chart type="bar" [labels]="months(d.hoursTrend)" [series]="hours" [height]="250"></app-rep-chart>
            </div>
            <div class="rep-panel">
              <div class="p-head">
                <span class="p-title">{{ 'rep.nineBox' | translate }}</span>
                <span class="p-hint" *ngIf="d.reviewName">{{ d.reviewName }}</span>
              </div>
              <div class="nine-mini" *ngIf="d.reviewName; else noReview">
                <ng-container *ngFor="let row of grid">
                  <div *ngFor="let b of row" class="cell" [ngClass]="boxTone(b)">{{ d.nineBox[b] || 0 }}<small>{{ 'talent.box.' + b | translate }}</small></div>
                </ng-container>
              </div>
              <ng-template #noReview><div class="empty">{{ 'rep.noReview' | translate }}</div></ng-template>
            </div>
          </div>
          <div class="rep-panel">
            <div class="p-head">
              <span class="p-title">{{ 'rep.hoursByDepartment' | translate }}</span><span class="spacer"></span>
              <app-table-tools tableId="rep-lt" [fileName]="'rep.learningTalent' | translate"></app-table-tools>
            </div>
            <div class="table-wrap">
              <table class="rep-table" id="rep-lt">
                <thead>
                  <tr>
                    <th>{{ 'rep.department' | translate }}</th><th class="num">{{ 'rep.employees' | translate }}</th>
                    <th class="num">{{ 'rep.trainingHours' | translate }}</th><th class="num">{{ 'rep.hoursPerEmployee' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let r of d.hoursByDepartment">
                    <td>{{ label(r.department) }}</td><td class="num">{{ r.employees }}</td><td class="num">{{ r.hours | number: '1.0-1' }}</td>
                    <td class="num">{{ r.perEmployee | number: '1.0-1' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepLearningTalentComponent extends ReportPage implements OnInit {
  d: LearningTalent | null = null;
  year = new Date().getFullYear();
  years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
  hours: RepSeries[] = [];
  grid = [
    [7, 8, 9],
    [4, 5, 6],
    [1, 2, 3],
  ];

  constructor(http: HttpService, tr: TranslateService) {
    super(http, tr);
  }

  ngOnInit(): void {
    this.load();
  }

  boxTone(b: number): string {
    return [6, 8, 9].includes(b) ? 'ok' : [3, 5, 7].includes(b) ? 'info' : b === 1 ? 'bad' : 'warn';
  }

  load(): void {
    this.loading = true;
    this.http.GET(ReportsController.learningTalent, [{ key: 'year', value: this.year }]).subscribe((res) => {
      this.loading = false;
      if (!res?.isSuccess) return;
      this.d = res.data;
      this.hours = [{ name: this.tr.instant('rep.trainingHours'), data: this.d!.hoursTrend.map((p) => p.value) }];
    });
  }
}

/** /reports — the hub of the reports */
@Component({
  selector: 'app-rep-hub',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="cards">
          <button type="button" class="card hub" *ngFor="let c of cards" (click)="go(c.route)">
            <div class="c-top"><mat-icon color="primary">{{ c.icon }}</mat-icon><span class="c-title">{{ 'rep.hub.' + c.key + '.t' | translate }}</span></div>
            <div class="c-meta">{{ 'rep.hub.' + c.key + '.d' | translate }}</div>
          </button>
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
  styles: [`.card.hub { font: inherit; text-align: start; background: none; cursor: pointer; } .card.hub:hover { border-color: var(--brand-primary); }`],
})
export class RepHubComponent {
  cards = [
    { key: 'overview', icon: 'groups', route: '/reports/overview' },
    { key: 'turnover', icon: 'sync_alt', route: '/reports/turnover' },
    { key: 'nitaqat', icon: 'flag', route: '/reports/nitaqat' },
    { key: 'payroll', icon: 'payments', route: '/reports/payroll' },
    { key: 'learningTalent', icon: 'school', route: '/reports/learning-talent' },
    { key: 'builder', icon: 'tune', route: '/reports/builder' },
    { key: 'saved', icon: 'bookmarks', route: '/reports/saved' },
    { key: 'powerBi', icon: 'hub', route: '/reports/power-bi' },
    { key: 'workforce', icon: 'badge', route: '/reports/workforce' },
  ];

  constructor(private router: Router) {}

  go(route: string): void {
    this.router.navigateByUrl(route);
  }
}

