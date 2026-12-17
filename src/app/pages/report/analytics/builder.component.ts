import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { ReportsController } from 'src/base/APIs/ReportsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { listOf } from '../../performance/performance.models';
import {
  AGG_FNS, AggFn, ChartType, Dataset, DatasetField, FilterOp, GRAINS, NO_VALUE_OPS, OPS, ReportColumn, ReportConfig, ReportDefinition,
  ReportFilter, ReportResult, blobErrorMessage, emptyConfig, saveBlob,
} from './reports.models';
import { RepChartType, RepSeries } from './rep-chart.component';
import { DrillSpec, decodeDrill } from '../../dashboards/drill';

/** translates field keys, operators and values of the builder (shared by the builder and the saved list) */
export class BuilderText {
  constructor(private tr: TranslateService) {}

  t(key: string, fallback?: string): string {
    const v = this.tr.instant(key);
    return v === key ? (fallback ?? key) : v;
  }

  dataset(key: string): string {
    return this.t(`rep.ds.${key}`, key);
  }

  field(key?: string | null): string {
    return key ? this.t(`rep.f.${key}`, key) : '';
  }

  column(c: ReportColumn): string {
    if (c.fn) return c.field ? `${this.t('rep.fn.' + c.fn)} ${this.field(c.field)}` : this.t('rep.fn.count');
    return c.grain ? `${this.field(c.field)} (${this.t('rep.grain.' + c.grain)})` : this.field(c.field ?? c.key);
  }

  value(v: any, c: ReportColumn): string {
    if (v === null || v === undefined || v === '') return '—';
    if (c.type === 'Bool' || typeof v === 'boolean') return v ? this.t('rep.yes') : this.t('rep.no');
    if (c.type === 'Enum' && !c.fn) return this.t(`rep.v.${v}`, String(v));
    if (typeof v === 'number') return (Math.round(v * 100) / 100).toLocaleString('en-US');
    return String(v);
  }
}

/**
 * /reports/builder (and /reports/builder/:id) — the custom report builder: dataset, columns or group by
 * with aggregates, filters, sort, limit and a chart; preview, save (private or shared with HR), Excel / CSV.
 */
@Component({
  selector: 'app-rep-builder',
  template: `
    <app-page-header></app-page-header>
    <!-- opened from a dashboard number: these are the records it was counted from -->
    <div class="drill-banner" *ngIf="drill" role="status">
      <mat-icon>manage_search</mat-icon>
      <div class="db-text">
        <b>{{ drill.title }}</b>
        <span>{{ 'dash.source.builderNote' | translate: { n: result?.total ?? '…' } }}</span>
      </div>
      <a mat-stroked-button *ngIf="drill.back" [routerLink]="backPath" [queryParams]="backQuery">
        <mat-icon>arrow_back</mat-icon>{{ 'dash.source.back' | translate }}
      </a>
    </div>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="builder">
          <div class="b-side">
            <!-- 1. dataset -->
            <div class="b-step">
              <div class="s-title"><span class="n">1</span>{{ 'rep.chooseData' | translate }}</div>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'rep.dataset' | translate }}</mat-label>
                <mat-select [ngModel]="c.dataset" (ngModelChange)="setDataset($event)">
                  <mat-option *ngFor="let d of datasets" [value]="d.key">{{ text.dataset(d.key) }}</mat-option>
                </mat-select>
              </mat-form-field>
              <div class="row-line" *ngIf="ds?.dateField" style="margin-top: 8px">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'rep.from' | translate }} ({{ text.field(ds?.dateField) }})</mat-label>
                  <input matInput type="date" [(ngModel)]="c.from" dir="ltr" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'rep.to' | translate }}</mat-label>
                  <input matInput type="date" [(ngModel)]="c.to" dir="ltr" />
                </mat-form-field>
              </div>
            </div>

            <!-- 2. mode: list or summary -->
            <div class="b-step">
              <div class="s-title"><span class="n">2</span>{{ 'rep.layout' | translate }}</div>
              <mat-button-toggle-group [value]="mode" (change)="setMode($event.value)">
                <mat-button-toggle value="list">{{ 'rep.modeList' | translate }}</mat-button-toggle>
                <mat-button-toggle value="summary">{{ 'rep.modeSummary' | translate }}</mat-button-toggle>
              </mat-button-toggle-group>
            </div>

            <!-- 3a. columns -->
            <div class="b-step" *ngIf="mode === 'list' && ds">
              <div class="s-title">
                <span class="n">3</span>{{ 'rep.columns' | translate }}<span class="spacer"></span>
                <button mat-button (click)="allFields(true)">{{ 'rep.all' | translate }}</button>
                <button mat-button (click)="allFields(false)">{{ 'rep.none' | translate }}</button>
              </div>
              <div class="field-list">
                <mat-checkbox *ngFor="let f of ds.fields" [checked]="c.fields.includes(f.key)" (change)="toggleField(f.key, $event.checked)">
                  {{ text.field(f.key) }}
                </mat-checkbox>
              </div>
            </div>

            <!-- 3b. group by + aggregates -->
            <div class="b-step" *ngIf="mode === 'summary' && ds">
              <div class="s-title"><span class="n">3</span>{{ 'rep.groupBy' | translate }}</div>
              <div class="row-line" *ngFor="let g of c.groupBy; let i = index">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-select [(ngModel)]="g.field" (ngModelChange)="g.grain = typeOf($event) === 'Date' ? 'month' : null">
                    <mat-option *ngFor="let f of groupable; trackBy: byKey" [value]="f.key">{{ text.field(f.key) }}</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow" *ngIf="typeOf(g.field) === 'Date'">
                  <mat-select [(ngModel)]="g.grain">
                    <mat-option *ngFor="let gr of grains" [value]="gr">{{ 'rep.grain.' + gr | translate }}</mat-option>
                  </mat-select>
                </mat-form-field>
                <button mat-icon-button (click)="c.groupBy.splice(i, 1)"><mat-icon>close</mat-icon></button>
              </div>
              <button mat-button color="primary" *ngIf="c.groupBy.length < 3" (click)="addGroup()"><mat-icon>add</mat-icon>{{ 'rep.addGroup' | translate }}</button>

              <div class="s-title" style="margin-top: 10px">{{ 'rep.measures' | translate }}</div>
              <div class="row-line" *ngFor="let a of c.aggregates; let i = index">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
                  <mat-select [(ngModel)]="a.fn" (ngModelChange)="fixAgg(a)">
                    <mat-option *ngFor="let fn of fns" [value]="fn">{{ 'rep.fn.' + fn | translate }}</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="a.fn !== 'count'">
                  <mat-select [(ngModel)]="a.field">
                    <mat-option *ngFor="let f of aggFields(a.fn); trackBy: byKey" [value]="f.key">{{ text.field(f.key) }}</mat-option>
                  </mat-select>
                </mat-form-field>
                <button mat-icon-button (click)="c.aggregates.splice(i, 1)"><mat-icon>close</mat-icon></button>
              </div>
              <button mat-button color="primary" (click)="c.aggregates.push({ fn: 'count', field: null })"><mat-icon>add</mat-icon>{{ 'rep.addMeasure' | translate }}</button>
            </div>

            <!-- 4. filters -->
            <div class="b-step" *ngIf="ds">
              <div class="s-title"><span class="n">4</span>{{ 'rep.filters' | translate }}</div>
              <div *ngFor="let f of c.filters; let i = index" style="margin-bottom: 6px">
                <div class="row-line">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-select [(ngModel)]="f.field" (ngModelChange)="resetFilter(f)">
                      <mat-option *ngFor="let x of ds.fields" [value]="x.key">{{ text.field(x.key) }}</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
                    <mat-select [(ngModel)]="f.op">
                      <mat-option *ngFor="let op of opsOf(f.field)" [value]="op">{{ 'rep.op.' + op | translate }}</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <button mat-icon-button (click)="c.filters.splice(i, 1)"><mat-icon>close</mat-icon></button>
                </div>
                <div class="row-line" *ngIf="needsValue(f.op)">
                  <ng-container [ngSwitch]="inputKind(f)">
                    <mat-form-field *ngSwitchCase="'enumMulti'" appearance="outline" subscriptSizing="dynamic">
                      <mat-select [(ngModel)]="f.values" multiple>
                        <mat-option *ngFor="let o of fieldOf(f.field)?.options" [value]="o">{{ text.t('rep.v.' + o, o) }}</mat-option>
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field *ngSwitchCase="'enum'" appearance="outline" subscriptSizing="dynamic">
                      <mat-select [(ngModel)]="f.value">
                        <mat-option *ngFor="let o of fieldOf(f.field)?.options" [value]="o">{{ text.t('rep.v.' + o, o) }}</mat-option>
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field *ngSwitchCase="'textList'" appearance="outline" subscriptSizing="dynamic">
                      <input matInput [ngModel]="(f.values || []).join(', ')" (ngModelChange)="f.values = splitList($event)" [placeholder]="'rep.commaList' | translate" />
                    </mat-form-field>
                    <ng-container *ngSwitchCase="'date'">
                      <mat-form-field appearance="outline" subscriptSizing="dynamic">
                        <input matInput type="date" [(ngModel)]="f.value" dir="ltr" />
                      </mat-form-field>
                      <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="f.op === 'between'">
                        <input matInput type="date" [(ngModel)]="f.value2" dir="ltr" />
                      </mat-form-field>
                    </ng-container>
                    <ng-container *ngSwitchCase="'number'">
                      <mat-form-field appearance="outline" subscriptSizing="dynamic">
                        <input matInput type="number" [(ngModel)]="f.value" dir="ltr" [placeholder]="f.op === 'lastDays' ? ('rep.days' | translate) : ''" />
                      </mat-form-field>
                      <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="f.op === 'between'">
                        <input matInput type="number" [(ngModel)]="f.value2" dir="ltr" />
                      </mat-form-field>
                    </ng-container>
                    <mat-form-field *ngSwitchDefault appearance="outline" subscriptSizing="dynamic">
                      <input matInput [(ngModel)]="f.value" maxlength="200" />
                    </mat-form-field>
                  </ng-container>
                </div>
              </div>
              <button mat-button color="primary" (click)="addFilter()"><mat-icon>add</mat-icon>{{ 'rep.addFilter' | translate }}</button>
            </div>

            <!-- 5. sort, limit, chart -->
            <div class="b-step" *ngIf="ds">
              <div class="s-title"><span class="n">5</span>{{ 'rep.sortAndChart' | translate }}</div>
              <div class="row-line">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'rep.sortBy' | translate }}</mat-label>
                  <mat-select [(ngModel)]="sortKey">
                    <mat-option [value]="''">—</mat-option>
                    <mat-option *ngFor="let k of sortKeys; trackBy: byKey" [value]="k.key">{{ k.label }}</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-checkbox [(ngModel)]="sortDesc">{{ 'rep.desc' | translate }}</mat-checkbox>
              </div>
              <div class="row-line">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="narrow">
                  <mat-label>{{ 'rep.limit' | translate }}</mat-label>
                  <input matInput type="number" min="1" max="50000" [(ngModel)]="c.limit" dir="ltr" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="mode === 'summary'">
                  <mat-label>{{ 'rep.chart' | translate }}</mat-label>
                  <mat-select [(ngModel)]="c.chart.type">
                    <mat-option *ngFor="let t of chartTypes" [value]="t">{{ 'rep.chartType.' + t | translate }}</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>
            </div>
          </div>

          <div class="b-main">
            <div class="b-actions">
              <div *ngIf="report">
                <b>{{ report.name }}</b>
                <small class="muted-text" *ngIf="!report.isMine">{{ 'rep.by' | translate: { name: report.ownerName } }}</small>
              </div>
              <span class="spacer"></span>
              <button mat-flat-button color="primary" (click)="run()" [disabled]="busy"><mat-icon>play_arrow</mat-icon>{{ 'rep.run' | translate }}</button>
              <button mat-stroked-button (click)="save(false)" [disabled]="busy"><mat-icon>save</mat-icon>{{ 'rep.save' | translate }}</button>
              <button mat-stroked-button *ngIf="report" (click)="save(true)" [disabled]="busy"><mat-icon>content_copy</mat-icon>{{ 'rep.saveAs' | translate }}</button>
              <button mat-stroked-button [matMenuTriggerFor]="exp" [disabled]="busy"><mat-icon>download</mat-icon>{{ 'rep.export' | translate }}</button>
              <mat-menu #exp="matMenu">
                <button mat-menu-item (click)="export('xlsx')"><mat-icon>grid_on</mat-icon>Excel</button>
                <button mat-menu-item (click)="export('csv')"><mat-icon>description</mat-icon>CSV</button>
              </mat-menu>
              <button mat-button (click)="reset()"><mat-icon>restart_alt</mat-icon>{{ 'rep.new' | translate }}</button>
            </div>
            <mat-progress-bar mode="indeterminate" *ngIf="busy"></mat-progress-bar>
            <ng-container *ngIf="result; else hint">
              <div class="muted-text small" style="margin-bottom: 6px">
                {{ 'rep.rows' | translate: { n: result.rows.length, total: result.total } }}
                <span *ngIf="result.truncated"> · {{ 'rep.truncated' | translate }}</span>
              </div>
              <div class="rep-panel" *ngIf="mode === 'summary' && c.chart.type !== 'none' && chart.labels.length" style="margin-bottom: 12px">
                <app-rep-chart [type]="chart.type" [labels]="chart.labels" [series]="chart.series" [height]="300"></app-rep-chart>
              </div>
              <div class="table-wrap tall">
                <table class="rep-table">
                  <thead><tr><th *ngFor="let col of result.columns" [class.num]="isNum(col)">{{ text.column(col) }}</th></tr></thead>
                  <tbody>
                    <tr *ngFor="let row of result.rows">
                      <td *ngFor="let v of row; let i = index" [class.num]="isNum(result.columns[i])">{{ text.value(v, result.columns[i]) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </ng-container>
            <ng-template #hint><div class="empty">{{ 'rep.builderHint' | translate }}</div></ng-template>
          </div>
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepBuilderComponent implements OnInit {
  datasets: Dataset[] = [];
  c: ReportConfig = emptyConfig();
  mode: 'list' | 'summary' = 'list';
  report: ReportDefinition | null = null;
  result: ReportResult | null = null;
  busy = false;
  sortKey = '';
  sortDesc = false;
  chart: { type: RepChartType; labels: string[]; series: RepSeries[] } = { type: 'bar', labels: [], series: [] };
  readonly fns = AGG_FNS;
  readonly grains = GRAINS;
  readonly chartTypes: ChartType[] = ['none', 'bar', 'line', 'pie'];
  text: BuilderText;
  byKey = (_: number, x: { key: string }) => x.key;
  /** set when opened from a dashboard (?drill=) */
  drill: DrillSpec | null = null;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private router: Router,
    tr: TranslateService,
  ) {
    this.text = new BuilderText(tr);
  }

  ngOnInit(): void {
    this.http.GET(ReportsController.datasets).subscribe((res) => {
      this.datasets = listOf<Dataset>(res);
      const id = Number(this.route.snapshot.paramMap.get('id'));
      this.drill = id ? null : decodeDrill(this.route.snapshot.queryParamMap.get('drill'));
      if (id) this.open(id);
      else if (this.drill && this.datasets.some((d) => d.key === this.drill!.config.dataset)) this.openDrill(this.drill);
      else this.setDataset('employees');
    });
  }

  /** a dashboard number: list its records with the dashboard's filters and run at once */
  private openDrill(spec: DrillSpec): void {
    this.mode = 'list';
    this.setDataset(spec.config.dataset!);
    const known = new Set((this.ds?.fields ?? []).map((f) => f.key));
    const fields = (spec.config.fields ?? []).filter((f) => known.has(f));
    if (fields.length) this.c.fields = fields;
    this.c.filters = (spec.config.filters ?? []).filter((f) => known.has(f.field));
    const [path, q] = (spec.back ?? '/').split('?');
    this.backPath = path || '/';
    this.backQuery = q ? Object.fromEntries(new URLSearchParams(q)) : {};
    this.run();
  }

  backPath = '/';
  backQuery: Record<string, string> = {};

  get ds(): Dataset | undefined {
    return this.datasets.find((d) => d.key === this.c.dataset);
  }

  fieldOf(key: string): DatasetField | undefined {
    return this.ds?.fields.find((f) => f.key === key);
  }

  typeOf(key: string): string {
    return this.fieldOf(key)?.type ?? 'Text';
  }

  get groupable(): DatasetField[] {
    return (this.ds?.fields ?? []).filter((f) => f.type !== 'Money');
  }

  aggFields(fn: AggFn): DatasetField[] {
    const all = this.ds?.fields ?? [];
    return fn === 'sum' || fn === 'avg' ? all.filter((f) => f.type === 'Number' || f.type === 'Money') : all;
  }

  fixAgg(a: { fn: AggFn; field?: string | null }): void {
    if (a.fn === 'count') a.field = null;
    else if (!this.aggFields(a.fn).some((f) => f.key === a.field)) a.field = this.aggFields(a.fn)[0]?.key ?? null;
  }

  opsOf(field: string): FilterOp[] {
    return OPS[(this.fieldOf(field)?.type ?? 'Text') as keyof typeof OPS];
  }

  needsValue(op: FilterOp): boolean {
    return !NO_VALUE_OPS.includes(op);
  }

  inputKind(f: ReportFilter): string {
    const t = this.typeOf(f.field);
    if (t === 'Enum') return f.op === 'in' ? 'enumMulti' : 'enum';
    if (f.op === 'in') return 'textList';
    if (f.op === 'lastDays') return 'number';
    if (t === 'Date') return 'date';
    if (t === 'Number' || t === 'Money') return 'number';
    return 'text';
  }

  splitList(v: string): string[] {
    return v.split(',').map((x) => x.trim()).filter((x) => x);
  }

  get sortKeys(): { key: string; label: string }[] {
    if (this.mode === 'list') return this.c.fields.map((f) => ({ key: f, label: this.text.field(f) }));
    const groups = this.c.groupBy.map((g) => ({ key: g.grain ? `${g.field}:${g.grain}` : g.field, label: this.text.field(g.field) }));
    const aggs = (this.c.aggregates.length ? this.c.aggregates : [{ fn: 'count' as AggFn, field: null }]).map((a) => ({
      key: a.field ? `${a.fn}:${a.field}` : a.fn,
      label: this.text.column({ key: '', field: a.field ?? undefined, fn: a.fn, type: 'Number' }),
    }));
    return [...groups, ...aggs];
  }

  setDataset(key: string): void {
    this.c = { ...emptyConfig(key), limit: this.c.limit || 1000 };
    this.result = null;
    this.sortKey = '';
    const d = this.datasets.find((x) => x.key === key);
    if (d) this.c.fields = d.fields.slice(0, 6).map((f) => f.key);
    if (this.mode === 'summary') this.setMode('summary');
  }

  setMode(m: 'list' | 'summary'): void {
    this.mode = m;
    this.result = null;
    this.sortKey = '';
    if (m === 'summary' && !this.c.groupBy.length) {
      const first = this.groupable.find((f) => f.type === 'Text' || f.type === 'Enum');
      if (first) this.c.groupBy = [{ field: first.key, grain: null }];
      if (!this.c.aggregates.length) this.c.aggregates = [{ fn: 'count', field: null }];
      if (this.c.chart.type === 'none') this.c.chart = { type: 'bar' };
    }
  }

  allFields(on: boolean): void {
    this.c.fields = on ? (this.ds?.fields ?? []).map((f) => f.key) : [];
  }

  toggleField(key: string, on: boolean): void {
    const order = (this.ds?.fields ?? []).map((f) => f.key);
    const set = new Set(this.c.fields);
    if (on) set.add(key);
    else set.delete(key);
    this.c.fields = order.filter((k) => set.has(k));
  }

  addGroup(): void {
    const used = new Set(this.c.groupBy.map((g) => g.field));
    const f = this.groupable.find((x) => !used.has(x.key));
    if (f) this.c.groupBy.push({ field: f.key, grain: f.type === 'Date' ? 'month' : null });
  }

  addFilter(): void {
    const f = this.ds?.fields[0];
    if (f) this.c.filters.push({ field: f.key, op: this.opsOf(f.key)[0], value: null, value2: null, values: [] });
  }

  resetFilter(f: ReportFilter): void {
    f.op = this.opsOf(f.field)[0];
    f.value = null;
    f.value2 = null;
    f.values = [];
  }

  /** the configuration to send: only what the current mode uses */
  private config(): ReportConfig {
    const c: ReportConfig = JSON.parse(JSON.stringify(this.c));
    if (this.mode === 'list') {
      c.groupBy = [];
      c.aggregates = [];
      c.chart = { type: 'none' };
    } else {
      c.fields = [];
    }
    c.filters = c.filters.map((f) => ({ ...f, value: f.value == null ? null : String(f.value), value2: f.value2 == null ? null : String(f.value2) }));
    c.sort = this.sortKey ? [{ key: this.sortKey, desc: this.sortDesc }] : [];
    c.limit = Math.min(Math.max(Number(c.limit) || 1000, 1), 50000);
    return c;
  }

  isNum(c: ReportColumn): boolean {
    return c.type === 'Number' || c.type === 'Money';
  }

  run(): void {
    this.busy = true;
    this.http.POST(ReportsController.preview, this.config()).subscribe((res) => {
      this.busy = false;
      if (!res?.isSuccess) {
        this.alert.fromResponse(res);
        return;
      }
      this.result = res.data;
      this.buildChart();
    });
  }

  private buildChart(): void {
    const r = this.result;
    const groups = this.c.groupBy.length;
    if (!r || this.mode !== 'summary' || !groups || this.c.chart.type === 'none') {
      this.chart = { type: 'bar', labels: [], series: [] };
      return;
    }
    const rows = r.rows.slice(0, 40);
    const labels = rows.map((row) => r.columns.slice(0, groups).map((c, i) => this.text.value(row[i], c)).join(' · '));
    let series = r.columns.slice(groups).map((c, j) => ({ name: this.text.column(c), data: rows.map((row) => Number(row[groups + j]) || 0) }));
    // measures on very different scales (a count and an average salary) do not share one axis: chart the first
    const peaks = series.map((s) => Math.max(...s.data, 0));
    if (series.length > 1 && Math.max(...peaks) > 10 * Math.max(Math.min(...peaks), 1)) series = series.slice(0, 1);
    const type: RepChartType = this.c.chart.type === 'pie' ? 'donut' : this.c.chart.type === 'line' ? 'line' : labels.length > 8 ? 'hbar' : 'bar';
    this.chart = { type, labels, series: type === 'donut' ? series.slice(0, 1) : series };
  }

  private open(id: number): void {
    this.busy = true;
    this.http.GET(ReportsController.get, [{ key: 'id', value: id }]).subscribe((res) => {
      this.busy = false;
      if (!res?.isSuccess) {
        this.alert.fromResponse(res);
        this.setDataset('employees');
        return;
      }
      const r: ReportDefinition = res.data;
      this.report = r;
      const base = emptyConfig(r.dataset);
      this.c = { ...base, ...r.config, chart: r.config.chart ?? base.chart };
      this.mode = this.c.groupBy.length ? 'summary' : 'list';
      this.sortKey = this.c.sort[0]?.key ?? '';
      this.sortDesc = this.c.sort[0]?.desc ?? false;
      this.run();
    });
  }

  save(asNew: boolean): void {
    const current = this.report && !asNew && this.report.isMine ? this.report : null;
    this.dialog
      .open(SaveReportDialogComponent, {
        width: '520px',
        data: { name: current?.name ?? (asNew && this.report ? `${this.report.name} (2)` : ''), description: current?.description, isShared: current?.isShared ?? false },
      })
      .afterClosed()
      .subscribe((v) => {
        if (!v) return;
        const body = { id: current?.id ?? 0, name: v.name, description: v.description, isShared: v.isShared, config: this.config() };
        this.busy = true;
        this.http.POST(ReportsController.save, body).subscribe((res) => {
          this.busy = false;
          if (!this.alert.fromResponse(res, 'shared.savedSuccessfully')) return;
          const id = res.data as number;
          if (id !== this.report?.id) this.router.navigate(['/reports/builder', id]).then(() => this.open(id));
          else this.open(id);
        });
      });
  }

  export(format: 'xlsx' | 'csv'): void {
    this.busy = true;
    const done = (b: Blob | null) => {
      this.busy = false;
      if (b) saveBlob(b, `${this.report?.name || this.text.dataset(this.c.dataset)}.${format}`);
    };
    this.http
      .POSTFile(ReportsController.exportConfig, this.config(), [{ key: 'format', value: format }])
      .subscribe({
        next: done,
        error: async (e) => {
          this.busy = false;
          this.alert.error(await blobErrorMessage(e));
        },
      });
  }

  reset(): void {
    this.report = null;
    this.result = null;
    this.mode = 'list';
    this.router.navigate(['/reports/builder']);
    this.setDataset(this.c.dataset || 'employees');
  }
}

/** name, description and sharing of a saved report */
@Component({
  selector: 'app-rep-save-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'rep.saveReport' | translate }}</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'rep.reportName' | translate }}</mat-label>
        <input matInput [(ngModel)]="v.name" maxlength="150" required cdkFocusInitial />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'rep.description' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="v.description" maxlength="500"></textarea>
      </mat-form-field>
      <mat-slide-toggle [(ngModel)]="v.isShared">{{ 'rep.shareWithHr' | translate }}</mat-slide-toggle>
      <div class="muted-text small" style="margin-top: 6px">{{ 'rep.shareHint' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!v.name?.trim()" (click)="ref.close(v)">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: [`.w-100 { width: 100%; } .muted-text { color: var(--brand-text-muted); } .small { font-size: 12px; }`],
})
export class SaveReportDialogComponent {
  v: { name: string; description?: string; isShared: boolean };

  constructor(public ref: MatDialogRef<SaveReportDialogComponent>, @Inject(MAT_DIALOG_DATA) data: any) {
    this.v = { name: data?.name ?? '', description: data?.description ?? '', isShared: !!data?.isShared };
  }
}

/** /reports/saved — my reports and the reports shared with HR: open, export, delete. */
@Component({
  selector: 'app-rep-saved',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rep-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'rep.searchReport' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
          <mat-button-toggle-group [(ngModel)]="scope">
            <mat-button-toggle value="all">{{ 'rep.all' | translate }}</mat-button-toggle>
            <mat-button-toggle value="mine">{{ 'rep.mine' | translate }}</mat-button-toggle>
            <mat-button-toggle value="shared">{{ 'rep.sharedWithMe' | translate }}</mat-button-toggle>
          </mat-button-toggle-group>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" routerLink="/reports/builder"><mat-icon>add</mat-icon>{{ 'rep.newReport' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="shown.length; else none">
          <div class="card" *ngFor="let r of shown">
            <div class="c-top">
              <mat-icon color="primary">{{ r.config.groupBy?.length ? 'bar_chart' : 'table_rows' }}</mat-icon>
              <span class="c-title">{{ r.name }}</span>
              <span class="pst info" *ngIf="r.isShared">{{ 'rep.shared' | translate }}</span>
            </div>
            <div class="c-meta">{{ text.dataset(r.dataset) }}<ng-container *ngIf="!r.isMine"> · {{ r.ownerName }}</ng-container></div>
            <div class="c-meta" *ngIf="r.description">{{ r.description }}</div>
            <div class="c-meta">
              {{ 'rep.updated' | translate }}: {{ r.updatedAt | date: 'yyyy-MM-dd' }}
              <ng-container *ngIf="r.lastRunAt"> · {{ 'rep.lastRun' | translate }}: {{ r.lastRunAt | date: 'yyyy-MM-dd' }}</ng-container>
            </div>
            <div class="c-actions">
              <button mat-stroked-button [routerLink]="['/reports/builder', r.id]"><mat-icon>play_arrow</mat-icon>{{ 'rep.open' | translate }}</button>
              <button mat-button (click)="export(r, 'xlsx')">Excel</button>
              <button mat-button (click)="export(r, 'csv')">CSV</button>
              <button mat-button color="warn" *ngIf="r.isMine" (click)="remove(r)">{{ 'actions.delete' | translate }}</button>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'rep.noSaved' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./reports.scss'],
})
export class RepSavedComponent implements OnInit {
  items: ReportDefinition[] = [];
  loading = false;
  search = '';
  scope: 'all' | 'mine' | 'shared' = 'all';
  text: BuilderText;

  constructor(private http: HttpService, private alert: AlertService, tr: TranslateService) {
    this.text = new BuilderText(tr);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(ReportsController.saved).subscribe((res) => {
      this.loading = false;
      this.items = listOf<ReportDefinition>(res);
    });
  }

  get shown(): ReportDefinition[] {
    const s = this.search.trim().toLowerCase();
    return this.items.filter(
      (r) =>
        (this.scope === 'all' || (this.scope === 'mine' ? r.isMine : !r.isMine)) &&
        (!s || r.name.toLowerCase().includes(s) || (r.description ?? '').toLowerCase().includes(s)),
    );
  }

  export(r: ReportDefinition, format: 'xlsx' | 'csv'): void {
    this.http
      .GETFile(ReportsController.export, [
        { key: 'id', value: r.id },
        { key: 'format', value: format },
      ])
      .subscribe({
        next: (b) => b && saveBlob(b, `${r.name}.${format}`),
        error: async (e) => this.alert.error(await blobErrorMessage(e)),
      });
  }

  async remove(r: ReportDefinition): Promise<void> {
    if (!(await this.alert.confirm('rep.confirmDelete', { name: r.name }, 'actions.delete', true))) return;
    this.http.POST(ReportsController.delete, r.id).subscribe((res) => this.alert.fromResponse(res, 'shared.savedSuccessfully') && this.load());
  }
}
