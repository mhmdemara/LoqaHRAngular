import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { HttpService } from 'src/base/services/http.service';
import { DashboardV2Controller } from 'src/base/APIs/DashboardV2Controller';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { CHART_PALETTE, STATUS_COLORS } from 'src/base/config/brand';
import { DashChartComponent, DashSeries } from '../dash-chart.component';
import { PeriodPreset, PlatformDashboard, delta, isoDate, presetRange, unwrapData } from '../dashboard.models';

/** platform owner dashboard across all companies: GET api/v1/dashboard/platform (superadmin) */
@Component({
  selector: 'app-platform-dashboard',
  standalone: true,
  imports: [CommonModule, TranslateModule, DashChartComponent],
  templateUrl: './platform-dashboard.component.html',
  styleUrls: ['./../dashboards.scss'],
})
export class PlatformDashboardComponent implements OnInit, OnDestroy {
  presets: PeriodPreset[] = ['month', 'lastMonth', 'quarter', 'year'];
  preset: PeriodPreset = 'month';
  data: PlatformDashboard | null = null;
  loading = true;
  failed = false;
  lang = 'ar';

  signups = { categories: [] as string[], series: [] as DashSeries[] };
  revenue = { categories: [] as string[], series: [] as DashSeries[] };
  status = { categories: [] as string[], series: [] as DashSeries[] };
  plans = { categories: [] as string[], series: [] as DashSeries[] };
  /** revenue chart takes slot 2 so it never looks like the same series as signups */
  revenueColor = [CHART_PALETTE[2]];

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
        if (this.data) this.build(this.data);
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
      .GET(DashboardV2Controller.platform, [
        { key: 'from', value: isoDate(from) },
        { key: 'to', value: isoDate(to) },
      ])
      .subscribe((res) => {
        this.loading = false;
        const d = unwrapData<PlatformDashboard>(res);
        if (!d) {
          this.failed = true;
          return;
        }
        this.data = d;
        this.build(d);
      });
  }

  n(v: number | null | undefined, digits = 0): string {
    if (v == null) return '–';
    return new Intl.NumberFormat(this.lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', { maximumFractionDigits: digits }).format(v);
  }

  delta = delta;
  abs = Math.abs;

  t(key: string, fallback?: string | null) {
    const v = this.translate.instant(key);
    return v === key ? fallback ?? key.split('.').pop()! : v;
  }

  /** subscription state colour (always shown with its label) */
  statusColor(s: string) {
    switch (s) {
      case 'Active':
      case 'PaymentSuccess':
        return STATUS_COLORS.good;
      case 'OnBoarding':
      case 'PaymentPending':
      case 'PlanChoose':
        return STATUS_COLORS.warning;
      case 'Expired':
      case 'PaymentFailed':
      case 'Banned':
        return STATUS_COLORS.critical;
      default:
        return STATUS_COLORS.neutral;
    }
  }

  daysLeft(iso: string | null) {
    if (!iso) return null;
    return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
  }

  private month(period: string) {
    const [y, m] = period.split('-').map(Number);
    return new Intl.DateTimeFormat(this.lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-US', { month: 'short' }).format(new Date(y, m - 1, 1));
  }

  private build(d: PlatformDashboard) {
    const cats = d.monthly.map((p) => this.month(p.period));
    this.signups = { categories: cats, series: [{ name: this.t('dash.platform.signups'), data: d.monthly.map((p) => p.values['signups'] ?? 0) }] };
    this.revenue = { categories: cats, series: [{ name: this.t('dash.platform.revenue'), data: d.monthly.map((p) => p.values['revenue'] ?? 0) }] };
    this.status = {
      categories: d.byStatus.map((s) => this.t('dash.subStatus.' + s.key, s.label)),
      series: [{ name: this.t('dash.platform.companies'), data: d.byStatus.map((s) => s.value) }],
    };
    this.plans = {
      categories: d.byPlan.map((p) => p.label || this.t('dash.platform.noPlan')),
      series: [{ name: this.t('dash.platform.companies'), data: d.byPlan.map((p) => p.value) }],
    };
  }
}
