import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { HttpService } from 'src/base/services/http.service';
import { DashboardV2Controller } from 'src/base/APIs/DashboardV2Controller';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { CHART_OTHER, STATUS_COLORS } from 'src/base/config/brand';
import { DashChartComponent, DashSeries } from '../dash-chart.component';
import { CompanyDashboard, NamedValue, PeriodPreset, delta, isoDate, presetRange, unwrapData } from '../dashboard.models';
import { DashPick, DashSourceComponent, DrillLink, between, eq, isTrue, overlaps, recordsLink } from '../drill';

/** the HR list that owns each request type of the dashboard */
export const REQUEST_LISTS: Record<string, string> = {
  leave: '/hr/all-leaves',
  permission: '/hr/all-excuse',
  travel: '/hr/all-business-trip',
  training: '/hr/all-training',
  expense: '/hr/all-expenses',
  resignation: '/hr/all-resignation',
  document: '/hr/all-letters',
  salaryCertificate: '/hr/all-letters',
  exitVisa: '/hr/all-reentry-visa',
  clearance: '/hr/all-clearance',
};

/** request types shown in the 12-month trend: exactly the 6 palette slots, in this fixed order */
const TREND_TYPES = ['leave', 'permission', 'travel', 'training', 'loan', 'expense'];

/** HR / admin dashboard for one company: GET api/v1/dashboard/company */
@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, DashChartComponent, DashSourceComponent],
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
    private direction: DirectionService,
    private router: Router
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
    this.links.clear();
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

  // ------------------------------------------------------------------ drill-down: where each number comes from
  /** period of the dashboard as yyyy-MM-dd (the API's "to" is the last day) */
  private get from(): string {
    return (this.data?.period.from ?? '').slice(0, 10);
  }
  private get to(): string {
    return (this.data?.period.to ?? '').slice(0, 10);
  }
  private get today(): string {
    return (this.data?.today.date ?? isoDate(new Date())).slice(0, 10);
  }
  private get periodText(): string {
    return this.t('dash.presets.' + this.preset);
  }
  private title(...parts: (string | null | undefined)[]): string {
    return parts.filter((x) => !!x).join(' · ');
  }

  go(link: DrillLink | null): void {
    if (link) this.router.navigate([link.route], { queryParams: link.query });
  }

  /** today's band: present / not checked in open the daily attendance report of today */
  get attendanceToday(): DrillLink {
    return this.memo('attendanceToday', () => ({ route: '/attendance/attendance-report', query: { date: this.today } }));
  }
  get onLeaveToday(): DrillLink {
    return this.memo('onLeaveToday', () => recordsLink(this.title(this.t('dash.today.onLeave'), this.t('dash.today.title')), 'leaves', [eq('status', 'Approved'), ...overlaps('fromDate', 'toDate', this.today, this.today)]));
  }
  get activeEmployees(): DrillLink {
    return this.memo('activeEmployees', () => recordsLink(this.t('dash.kpi.activeEmployees'), 'employees', [isTrue('active')]));
  }
  get joiners(): DrillLink {
    return this.memo('joiners', () => recordsLink(this.title(this.t('dash.kpi.joiners'), this.periodText), 'employees', [between('startDate', this.from, this.to)]));
  }
  requestList(type: string): DrillLink | null {
    return this.memo('list:' + type, () => this.makeRequestList(type));
  }
  private makeRequestList(type: string): DrillLink | null {
    if (type === 'leave')
      return recordsLink(this.title(this.t('dash.requestTypes.leave'), this.periodText), 'leaves', [between('requestedAt', this.from, this.to)]);
    return REQUEST_LISTS[type] ? { route: REQUEST_LISTS[type] } : null;
  }
  /** a status segment of a request type row (leave only: the other lists do not filter by status) */
  requestStatus(type: string, status: string): DrillLink | null {
    if (type !== 'leave') return this.requestList(type);
    return recordsLink(this.title(this.t('dash.requestTypes.leave'), this.t('dash.status.' + status.toLowerCase()), this.periodText), 'leaves', [
      eq('status', status),
      between('requestedAt', this.from, this.to),
    ]);
  }
  get leaveDays(): DrillLink {
    return this.memo('leaveDays', () => recordsLink(this.title(this.t('dash.charts.leaveDays'), this.periodText), 'leaves', [eq('status', 'Approved'), ...overlaps('fromDate', 'toDate', this.from, this.to)]));
  }
  get headcount(): DrillLink {
    return this.activeEmployees;
  }
  get applications(): DrillLink {
    return this.memo('applications', () => recordsLink(this.title(this.t('dash.applications'), this.periodText), 'applications', [between('appliedAt', this.from, this.to)]));
  }
  get hires(): DrillLink {
    return this.memo('hires', () => recordsLink(this.title(this.t('dash.kpi.hires'), this.periodText), 'applications', [eq('stage', 'Hired'), between('stageChangedAt', this.from, this.to)]));
  }
  get upcoming(): DrillLink {
    return this.memo('upcoming', () => {
      const in14 = new Date(this.today);
      in14.setDate(in14.getDate() + 13);
      return recordsLink(this.t('dash.upcoming.title'), 'leaves', [eq('status', 'Approved'), between('fromDate', this.today, isoDate(in14))]);
    });
  }
  get evaluation(): DrillLink | null {
    return this.memo('evaluation', () => (this.data?.evaluation.cycleId ? { route: '/evaluation/admin/cycles/' + this.data.evaluation.cycleId } : null));
  }
  pendingOfType(key: string): DrillLink {
    return this.memo('pending:' + key, () => ({ route: '/request-management/all-pending-requests', query: { type: key } }));
  }

  /** links are built once per response: the same object on every change detection */
  private links = new Map<string, any>();
  private memo<T>(key: string, make: () => T): T {
    if (!this.links.has(key)) this.links.set(key, make());
    return this.links.get(key);
  }

  // chart clicks
  pickTrend(p: DashPick): void {
    const point = this.data?.requestsTrend[p.index];
    const type = TREND_TYPES[p.series];
    if (!point || !type) return;
    if (type !== 'leave') return this.go(this.requestList(type));
    const [y, m] = point.period.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    const from = `${point.period.slice(0, 7)}-01`;
    const to = `${point.period.slice(0, 7)}-${String(last).padStart(2, '0')}`;
    this.go(recordsLink(this.title(this.t('dash.requestTypes.leave'), this.month(point.period) + ' ' + y), 'leaves', [between('requestedAt', from, to)]));
  }
  pickAttendance(p: DashPick): void {
    const day = this.data?.attendanceTrend[p.index]?.period;
    if (day) this.go({ route: '/attendance/attendance-report', query: { date: day.slice(0, 10) } });
  }
  pickLeaveType(p: DashPick): void {
    const top = [...(this.data?.leaveDaysByType ?? [])].sort((a, b) => b.value - a.value);
    const item = p.index < 7 ? top[p.index] : null; // past 7 = "Other"
    if (!item) return this.go(this.leaveDays);
    this.go(recordsLink(this.title(item.label, this.periodText), 'leaves', [eq('status', 'Approved'), eq('leaveType', item.label ?? ''), ...overlaps('fromDate', 'toDate', this.from, this.to)]));
  }
  pickTeam(p: DashPick): void {
    const top = [...(this.data?.headcountByTeam ?? [])].sort((a, b) => b.value - a.value);
    const item = p.index < 7 ? top[p.index] : null;
    if (!item) return this.go(this.activeEmployees);
    const team = item.label ? eq('team', item.label) : { field: 'team', op: 'empty' as const };
    this.go(recordsLink(this.title(this.t('dash.employees'), item.label || this.t('dash.noTeam')), 'employees', [isTrue('active'), team]));
  }
  pickStage(p: DashPick): void {
    const stages = (this.data?.recruitment.byStage ?? []).filter((s) => !['Rejected', 'Withdrawn', 'OnHold'].includes(s.key));
    const s = stages[p.index];
    if (s) this.go(recordsLink(this.title(this.t('dash.stages.' + s.key, s.label), this.periodText), 'applications', [eq('stage', s.key), between('appliedAt', this.from, this.to)]));
  }
}
