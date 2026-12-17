import { Component, EventEmitter, Input, NgZone, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { NgApexchartsModule } from 'ng-apexcharts';
import { BRAND_NEUTRALS, CHART_UI, chartColors } from 'src/base/config/brand';
import { DashPick, DashSourceComponent, DrillLink } from './drill';

export interface DashSeries {
  name: string;
  data: number[];
}

@Component({
  selector: 'app-dash-chart',
  standalone: true,
  imports: [CommonModule, TranslateModule, NgApexchartsModule, DashSourceComponent],
  template: `
    <section class="dc" [class.dc--pick]="clickable" [attr.aria-label]="title">
      <header class="dc__head">
        <div>
          <h3>{{ title }}</h3>
          @if (subtitle) { <p>{{ subtitle }}</p> }
        </div>
        @if (hasData) {
          <button type="button" class="dc__toggle" (click)="asTable = !asTable" [attr.aria-pressed]="asTable">
            {{ (asTable ? 'dash.showChart' : 'dash.showTable') | translate }}
          </button>
        }
      </header>

      @if (!hasData) {
        <div class="dc__empty">{{ emptyText || ('dash.noData' | translate) }}</div>
      } @else if (asTable) {
        <div class="dc__table">
          <table>
            <thead>
              <tr>
                <th scope="col"></th>
                @for (s of series; track s.name) { <th scope="col">{{ s.name }}</th> }
              </tr>
            </thead>
            <tbody>
              @for (c of categories; track $index; let i = $index) {
                <tr>
                  <th scope="row">
                    @if (clickable) { <button type="button" class="dc__cat" (click)="emitPick(i, 0)">{{ c }}</button> } @else { {{ c }} }
                  </th>
                  @for (s of series; track s.name) { <td>{{ format(s.data[i]) }}</td> }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <apx-chart
          [series]="apexSeries"
          [chart]="chart"
          [xaxis]="xaxis"
          [yaxis]="yaxis"
          [colors]="colors"
          [plotOptions]="plotOptions"
          [stroke]="stroke"
          [fill]="fill"
          [grid]="grid"
          [legend]="legend"
          [dataLabels]="dataLabels"
          [tooltip]="tooltip"
          [markers]="markers"
        ></apx-chart>
      }
      @if (sourceLabel) {
        <app-dash-source [label]="sourceLabel" [link]="sourceLink" [hint]="clickable && hasData ? ('dash.source.clickHint' | translate) : ''"></app-dash-source>
      }
    </section>
  `,
  styles: [
    `
      :host { display: block; min-width: 0; }
      .dc { background: var(--brand-surface); border: 1px solid var(--brand-border-soft); border-radius: 18px; padding: 18px 18px 8px; height: 100%; display: flex; flex-direction: column; }
      .dc__head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 4px; }
      .dc__head h3 { margin: 0; font-size: 16px; font-weight: 600; color: var(--brand-ink); }
      .dc__head p { margin: 2px 0 0; font-size: 13px; color: var(--brand-text-muted); }
      .dc__toggle { flex: none; border: 0; background: none; color: var(--brand-primary); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
      .dc__toggle:hover { background: var(--brand-surface-soft); }
      .dc__toggle:focus-visible { outline: 2px solid var(--brand-accent); }
      .dc__empty { flex: 1; display: grid; place-items: center; min-height: 160px; color: var(--brand-text-subtle); font-size: 14px; text-align: center; }
      .dc__table { overflow: auto; max-height: 320px; margin: 8px 0 10px; }
      table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
      th, td { padding: 7px 10px; border-bottom: 1px solid var(--brand-border-soft); text-align: start; white-space: nowrap; }
      thead th { color: var(--brand-text-muted); font-weight: 600; position: sticky; top: 0; background: var(--brand-surface); }
      td { font-variant-numeric: tabular-nums; }
      .dc--pick ::ng-deep .apexcharts-series path, .dc--pick ::ng-deep .apexcharts-marker, .dc--pick ::ng-deep .apexcharts-bar-area { cursor: pointer; }
      .dc__cat { border: 0; background: none; padding: 0; font: inherit; color: var(--brand-primary); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
    `,
  ],
})
export class DashChartComponent implements OnChanges {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() emptyText = '';
  /** bar = vertical columns, hbar = horizontal bars (ranked categories), line, area */
  @Input() type: 'bar' | 'hbar' | 'line' | 'area' = 'bar';
  @Input() stacked = false;
  @Input() categories: string[] = [];
  @Input() series: DashSeries[] = [];
  /** explicit colors (e.g. status colors); default = brand palette in fixed order */
  @Input() colorList: string[] | null = null;
  @Input() height = 280;
  /** suffix for tooltips / table, e.g. '%' or ' SAR' */
  @Input() unit = '';
  @Input() locale = 'ar';
  /** "Source: …" line under the chart, and the link to all its records */
  @Input() sourceLabel = '';
  @Input() sourceLink: DrillLink | null = null;
  /** a bar / point was clicked: open the records of that category */
  @Output() pick = new EventEmitter<DashPick>();

  constructor(private zone: NgZone) {}

  get clickable(): boolean {
    return this.pick.observed;
  }

  private lastPick = 0;
  emitPick(index: number, series: number): void {
    // apexcharts may report one click through two events
    if (index < 0 || Date.now() - this.lastPick < 300) return;
    this.lastPick = Date.now();
    this.zone.run(() => this.pick.emit({ index, series: Math.max(series, 0) }));
  }

  asTable = false;
  hasData = false;
  apexSeries: any[] = [];
  chart: any = {};
  xaxis: any = {};
  yaxis: any = {};
  colors: string[] = [];
  plotOptions: any = {};
  stroke: any = {};
  fill: any = {};
  grid: any = {};
  legend: any = {};
  dataLabels: any = { enabled: false };
  tooltip: any = {};
  markers: any = {};

  format = (v: number | null | undefined) =>
    v == null ? '–' : new Intl.NumberFormat(this.locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', { maximumFractionDigits: 1 }).format(v) + this.unit;

  ngOnChanges(): void {
    this.hasData = this.series.some((s) => s.data.some((v) => !!v));
    const horizontal = this.type === 'hbar';
    const isLine = this.type === 'line' || this.type === 'area';
    const multi = this.series.length > 1;
    const muted = CHART_UI.text;

    this.apexSeries = this.series.map((s) => ({ name: s.name, data: s.data }));
    this.colors = this.colorList ?? chartColors(this.series.length);
    this.chart = {
      type: horizontal ? 'bar' : this.type,
      height: horizontal ? Math.max(this.height, 34 * this.categories.length + 40) : this.height,
      stacked: this.stacked,
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: 'inherit',
      animations: { enabled: false },
      events: {
        dataPointSelection: (_e: any, _c: any, cfg: any) => this.emitPick(cfg?.dataPointIndex ?? -1, cfg?.seriesIndex ?? 0),
        markerClick: (_e: any, _c: any, cfg: any) => this.emitPick(cfg?.dataPointIndex ?? -1, cfg?.seriesIndex ?? 0),
        // area / line: a click anywhere on the column of a point
        click: (_e: any, _c: any, cfg: any) => {
          if (this.type === 'area' || this.type === 'line') this.emitPick(cfg?.dataPointIndex ?? -1, cfg?.seriesIndex ?? 0);
        },
        xAxisLabelClick: (_e: any, _c: any, cfg: any) => this.emitPick(cfg?.labelIndex ?? -1, 0),
      },
      parentHeightOffset: 0,
    };
    this.plotOptions = {
      bar: {
        horizontal,
        borderRadius: 4,
        borderRadiusApplication: 'end',
        borderRadiusWhenStacked: 'last',
        columnWidth: this.categories.length > 8 ? '62%' : '46%',
        barHeight: '62%',
        // one series of ranked bars: color by series, not per bar
        distributed: false,
      },
    };
    // 2px surface gap between adjacent fills; 2px lines
    this.stroke = isLine ? { width: 2, curve: 'straight' } : { show: true, width: 2, colors: [CHART_UI.surface] };
    this.fill = this.type === 'area' ? { type: 'solid', opacity: 0.12 } : { opacity: 1 };
    this.markers = isLine ? { size: 0, hover: { size: 5 }, strokeColors: CHART_UI.surface, strokeWidth: 2 } : {};
    this.grid = {
      borderColor: CHART_UI.grid,
      strokeDashArray: 0,
      xaxis: { lines: { show: horizontal } },
      yaxis: { lines: { show: !horizontal } },
      padding: { left: 10, right: 18 },
    };
    this.xaxis = {
      categories: this.categories,
      labels: {
        style: { colors: muted, fontSize: '12px' },
        // apex rotates only when labels do not fit (narrow screens)
        rotate: -45,
        rotateAlways: false,
        hideOverlappingLabels: true,
        trim: false,
        formatter: horizontal ? (v: number) => this.short(v) : undefined,
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tickAmount: isLine && this.categories.length > 12 ? 6 : undefined,
      tooltip: { enabled: false },
    };
    this.yaxis = {
      labels: {
        style: { colors: horizontal ? BRAND_NEUTRALS.text : muted, fontSize: horizontal ? '13px' : '12px' },
        formatter: horizontal ? undefined : (v: number) => this.short(v),
        maxWidth: 180,
      },
      min: 0,
      forceNiceScale: true,
    };
    this.legend = {
      show: multi,
      position: 'top',
      horizontalAlign: 'start',
      fontSize: '13px',
      labels: { colors: BRAND_NEUTRALS.text },
      markers: { width: 10, height: 10, radius: 3 },
      itemMargin: { horizontal: 10, vertical: 2 },
    };
    this.tooltip = {
      shared: isLine || this.stacked,
      intersect: false,
      followCursor: false,
      y: { formatter: (v: number) => this.format(v) },
    };
  }

  private short(v: number): string {
    if (v == null || isNaN(v)) return '';
    const abs = Math.abs(v);
    const loc = this.locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US';
    if (abs >= 1_000_000) return new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format(v / 1_000_000) + 'M';
    if (abs >= 10_000) return new Intl.NumberFormat(loc, { maximumFractionDigits: 0 }).format(v / 1000) + 'K';
    return new Intl.NumberFormat(loc, { maximumFractionDigits: 0 }).format(v);
  }
}
