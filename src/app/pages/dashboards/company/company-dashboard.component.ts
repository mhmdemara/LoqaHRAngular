import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { HttpService } from 'src/base/services/http.service';
import { DashboardV2Controller } from 'src/base/APIs/DashboardV2Controller';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { CHART_OTHER, STATUS_COLORS } from 'src/base/config/brand';
import { DashChartComponent, DashSeries } from '../dash-chart.component';
import { CompanyDashboard, NamedValue, PeriodPreset, delta, isoDate, presetRange, unwrapData } from '../dashboard.models';

/** request types shown in the 12-month trend: exactly the 6 palette slots, in this fixed order */
const TREND_TYPES = ['leave', 'permission', 'travel', 'training', 'loan', 'expense'];

/** HR / admin dashboard for one company: GET api/v1/dashboard/company */
@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, DashChartComponent],
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./../dashboards.scss'],
})
export class CompanyDashboardComponent implements OnInit, OnDestroy {
  presets: PeriodPreset[] = ['month', 'lastMonth', 'quarter', 'year'];
  preset: PeriodPreset = 'month';
  data: CompanyDashboard | null = null;
  loading = true;
  failed = false;
  lang = 'ar';

  // chart inputs (built once per response)
  trend = { categories: [] as string[], series: [] as DashSeries[] };
  attendance = { categories: [] as string[], series: [] as DashSeries[] };
  leaveTypes = { categories: [] as string[], series: [] as DashSeries[] };
  teams = { categories: [] as string[], series: [] as DashSeries[] };
  funnel = { categories: [] as string[], series: [] as DashSeries[] };
  maxRequests = 1;
  statusColors = STATUS_COLORS;

  private sub = new Subscription();

  constructor(
    private http: HttpService,
    private translate: TranslateService,
    private direction: DirectionService
  ) {}

  ngOnInit(): void {
    this.sub.add(
      this.direction.lang$.subscribe((l) => {
        this.lang = l || 'ar';
        if (this.data) this.build(this.data); // relabel charts
      })
    );
    this.load();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  setPreset(p: PeriodPreset) {
    if (this.preset === p) return;
    this.preset = p;
    this.load();
  }

  load() {
    const { from, to } = presetRange(this.preset);
    this.loading = true;
    this.failed = false;
    this.http
      .GET(DashboardV2Controller.company, [
        { key: 'from', value: isoDate(from) },
        { key: 'to', value: isoDate(to) },
      ])
      .subscribe((res) => {
        this.loading = false;
        const d = unwrapData<CompanyDashboard>(res);
        if (!d) {
          this.failed = true;
          return;
        }
        this.data = d;
        this.build(d);
      });
  }

  // ------------------------------------------------------------------ helpers for the template
  n(v: number | null | undefined, digits = 0): string {
    if (v == null) return '–';
    return new Intl.NumberFormat(this.lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', { maximumFractionDigits: digits }).format(v);
  }

  delta = delta;

  pct(part: number, total: number) {
    return total > 0 ? (part / total) * 100 : 0;
  }

  t(key: string, fallback?: string | null) {
    const v = this.translate.instant(key);
    return v === key ? fallback ?? key.split('.').pop()! : v;
  }

  get todayTotal() {
    const t = this.data?.today;
    return t ? t.present + t.onLeave + t.notCheckedIn : 0;
  }

  get requestsTotal() {
    return this.data?.requests.reduce((s, r) => s + r.total, 0) ?? 0;
  }

  get pendingRequests() {
    return this.data?.requests.reduce((s, r) => s + (r.hasStatus ? r.pending : 0), 0) ?? 0;
  }

  /** "Male 40, Female 22" under the team chart */
  get genderText(): string {
    const g = this.data?.headcountByGender ?? [];
    return g
      .filter((x) => x.value > 0)
      .map((x) => `${this.t('dash.gender.' + x.key, x.label)} ${this.n(x.value)}`)
      .join(this.lang === 'ar' ? '، ' : ', ');
  }

  // ------------------------------------------------------------------ chart building
  private month(period: string) {
    const [y, m] = period.split('-').map(Number);
    return new Intl.DateTimeFormat(this.lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-US', { month: 'short' }).format(new Date(y, m - 1, 1));
  }

  /** short day label "14/11" so 30 points fit on the axis */
  private day(period: string) {
    const [, m, d] = period.split('-').map(Number);
    return `${d}/${m}`;
  }

  /** ranked list: top n, the rest folded into "Other" */
  private topN(list: NamedValue[], n: number, labelOf: (x: NamedValue) => string) {
    const sorted = [...list].sort((a, b) => b.value - a.value);
    const head = sorted.slice(0, n);
    const rest = sorted.slice(n).reduce((s, x) => s + x.value, 0);
    const categories = head.map(labelOf);
    const data = head.map((x) => x.value);
    if (rest > 0) {
      categories.push(this.t('dash.other'));
      data.push(rest);
    }
    return { categories, data };
  }

  private build(d: CompanyDashboard) {
    this.trend = {
      categories: d.requestsTrend.map((p) => this.month(p.period)),
      series: TREND_TYPES.map((type) => ({
        name: this.t('dash.requestTypes.' + type),
        data: d.requestsTrend.map((p) => p.values[type] ?? 0),
      })),
    };

    this.attendance = {
      categories: d.attendanceTrend.map((p) => this.day(p.period)),
      series: [{ name: this.t('dash.present'), data: d.attendanceTrend.map((p) => p.values['present'] ?? 0) }],
    };

    const lt = this.topN(d.leaveDaysByType, 7, (x) => x.label || this.t('dash.unknown'));
    this.leaveTypes = { categories: lt.categories, series: [{ name: this.t('dash.leaveDays'), data: lt.data }] };

    const tm = this.topN(d.headcountByTeam, 7, (x) => x.label || this.t('dash.noTeam'));
    this.teams = { categories: tm.categories, series: [{ name: this.t('dash.employees'), data: tm.data }] };

    // funnel: open stages in pipeline order (rejected / withdrawn / on hold are not funnel steps)
    const stages = d.recruitment.byStage.filter((s) => !['Rejected', 'Withdrawn', 'OnHold'].includes(s.key));
    this.funnel = {
      categories: stages.map((s) => this.t('dash.stages.' + s.key, s.label)),
      series: [{ name: this.t('dash.applications'), data: stages.map((s) => s.value) }],
    };

    this.maxRequests = Math.max(1, ...d.requests.map((r) => r.total));
  }

  otherColor = CHART_OTHER;
}
