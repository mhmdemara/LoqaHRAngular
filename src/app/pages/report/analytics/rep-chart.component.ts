import { Component, EventEmitter, Input, NgZone, OnChanges, Output } from '@angular/core';
import { CHART_UI, STATUS_COLORS, chartColors } from 'src/base/config/brand';

export type RepChartType = 'bar' | 'hbar' | 'line' | 'donut' | 'combo' | 'stacked';
export interface RepSeries { name: string; data: number[]; type?: 'column' | 'line'; }

/**
 * One chart of the reports pages (ApexCharts): bars, horizontal bars, line, donut, stacked bars, or
 * bars with a line on a second axis (combo). Colors follow the brand palette in a fixed order.
 */
@Component({
  selector: 'app-rep-chart',
  template: `
    <div class="rep-chart" [class.pick]="pick.observed" *ngIf="ready; else empty">
      <apx-chart
        [series]="opts.series"
        [chart]="opts.chart"
        [labels]="opts.labels"
        [xaxis]="opts.xaxis"
        [yaxis]="opts.yaxis"
        [colors]="opts.colors"
        [plotOptions]="opts.plotOptions"
        [dataLabels]="opts.dataLabels"
        [legend]="opts.legend"
        [stroke]="opts.stroke"
        [grid]="opts.grid"
        [tooltip]="opts.tooltip"
        [markers]="opts.markers"
      ></apx-chart>
    </div>
    <ng-template #empty><div class="rep-chart-empty">{{ 'rep.noData' | translate }}</div></ng-template>
  `,
  styles: [
    `
      .rep-chart { direction: ltr; min-height: 60px; }
      .rep-chart.pick ::ng-deep .apexcharts-series path, .rep-chart.pick ::ng-deep .apexcharts-marker, .rep-chart.pick ::ng-deep .apexcharts-pie-area { cursor: pointer; }
      .rep-chart-empty { padding: 32px 8px; text-align: center; color: var(--brand-text-muted); font-size: 13px; }
    `,
  ],
})
export class RepChartComponent implements OnChanges {
  @Input() type: RepChartType = 'bar';
  @Input() labels: string[] = [];
  @Input() series: RepSeries[] = [];
  @Input() height = 280;
  /** suffix of the values (e.g. '%') */
  @Input() suffix = '';
  /** fixed colors (otherwise the brand palette) */
  @Input() colors?: string[];
  /** the line of a combo chart is a rate (second axis, suffix %) */
  @Input() lineSuffix = '%';

  /** a bar / slice / point was clicked (index of the label, index of the series) */
  @Output() pick = new EventEmitter<{ index: number; series: number }>();

  opts: any = {};
  ready = false;
  private lastPick = 0;

  constructor(private zone: NgZone) {}

  private emitPick(index: number, series: number): void {
    if (index == null || index < 0 || Date.now() - this.lastPick < 300) return;
    this.lastPick = Date.now();
    this.zone.run(() => this.pick.emit({ index, series: Math.max(series ?? 0, 0) }));
  }

  ngOnChanges(): void {
    const hasData = this.series.some((s) => s.data.some((v) => v));
    this.ready = this.labels.length > 0 && hasData;
    if (!this.ready) return;
    const fmt = (suffix: string) => (v: number) => (v == null ? '' : `${Math.round(v * 10) / 10}${suffix}`);
    const base = {
      chart: {
        type: 'bar', height: this.height, fontFamily: 'inherit', foreColor: CHART_UI.text, toolbar: { show: false }, animations: { enabled: false },
        events: {
          dataPointSelection: (_e: any, _c: any, cfg: any) => this.emitPick(cfg?.dataPointIndex, cfg?.seriesIndex),
          markerClick: (_e: any, _c: any, cfg: any) => this.emitPick(cfg?.dataPointIndex, cfg?.seriesIndex),
        },
      },
      grid: { borderColor: CHART_UI.grid, strokeDashArray: 3 },
      dataLabels: { enabled: false },
      legend: { show: this.series.length > 1, position: 'top', horizontalAlign: 'left' },
      tooltip: { y: { formatter: fmt(this.suffix) } },
      stroke: { width: 0 },
      labels: undefined as any,
      plotOptions: {},
      yaxis: { labels: { formatter: fmt(this.suffix) } } as any,
      xaxis: { categories: this.labels } as any,
    };
    const colors = this.colors ?? chartColors(this.type === 'donut' ? this.labels.length : this.series.length);

    switch (this.type) {
      case 'donut':
        this.opts = {
          ...base,
          series: this.series[0]?.data ?? [],
          labels: this.labels,
          colors,
          chart: { ...base.chart, type: 'donut' },
          legend: { show: true, position: 'bottom' },
          stroke: { width: 2, colors: [CHART_UI.surface] },
          dataLabels: { enabled: true, formatter: (v: number) => `${Math.round(v)}%` },
          plotOptions: { pie: { donut: { size: '62%' } } },
          xaxis: undefined,
          yaxis: undefined,
        };
        break;
      case 'line':
        this.opts = {
          ...base,
          series: this.series,
          colors,
          chart: { ...base.chart, type: 'line' },
          stroke: { width: 3, curve: 'smooth' },
        };
        break;
      case 'hbar':
        this.opts = {
          ...base,
          series: this.series,
          colors,
          chart: { ...base.chart, type: 'bar', height: Math.max(this.height, this.labels.length * 30 + 60) },
          plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '62%' } },
          xaxis: { categories: this.labels, labels: { formatter: fmt(this.suffix) } },
          yaxis: { labels: { maxWidth: 200 } },
        };
        break;
      case 'stacked':
        this.opts = {
          ...base,
          series: this.series,
          colors,
          chart: { ...base.chart, type: 'bar', stacked: true },
          plotOptions: { bar: { borderRadius: 3, columnWidth: '55%' } },
        };
        break;
      case 'combo': {
        const lineIdx = this.series.findIndex((s) => s.type === 'line');
        const cols = this.series.filter((s) => s.type !== 'line').length;
        this.opts = {
          ...base,
          series: this.series.map((s) => ({ ...s, type: s.type ?? 'column' })),
          colors: this.series.map((s, i) => (s.type === 'line' ? STATUS_COLORS.critical : colors[Math.min(i, cols - 1)] ?? colors[0])),
          chart: { ...base.chart, type: 'line' },
          stroke: { width: this.series.map((s) => (s.type === 'line' ? 3 : 0)), curve: 'straight' },
          markers: { size: this.series.map((s) => (s.type === 'line' ? 4 : 0)) },
          plotOptions: { bar: { borderRadius: 3, columnWidth: '55%' } },
          legend: { show: true, position: 'top', horizontalAlign: 'left' },
          yaxis: this.series.map((s, i) =>
            i === lineIdx
              ? { opposite: true, seriesName: s.name, labels: { formatter: fmt(this.lineSuffix) } }
              : { seriesName: this.series.find((x) => x.type !== 'line')?.name, show: i === 0, labels: { formatter: fmt('') } },
          ),
          tooltip: { shared: true, intersect: false },
        };
        break;
      }
      default:
        this.opts = {
          ...base,
          series: this.series,
          colors,
          plotOptions: { bar: { borderRadius: 4, columnWidth: this.labels.length > 8 ? '70%' : '45%', distributed: false } },
        };
    }
  }
}
