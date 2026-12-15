import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, debounceTime, takeUntil } from 'rxjs';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import {
  HR_ONLY_COLUMNS,
  HR_ON_BEHALF,
  REQUEST_TYPES,
  RequestColumn,
  RequestMode,
  RequestTypeDef,
  isOpenRequest,
  requestType,
} from './ess-requests.config';
import { RequestFormDialogComponent, RequestFormData } from './request-form-dialog.component';
import { RequestPreviewDialogComponent, RequestPreviewData } from '../request-management/approval-shared/approval-shared';

/**
 * One screen for all self-service requests:
 *   /requests/:type       the employee's own requests  (mode "self")
 *   /requests/hr/:type    HR: every employee's requests + request on behalf (mode "hr")
 * The request types (fields, columns, endpoints) live in ess-requests.config.ts.
 */
@Component({
  selector: 'app-requests-page',
  templateUrl: './requests-page.component.html',
  styleUrls: ['./requests-page.component.scss'],
})
export class RequestsPageComponent implements OnInit, OnDestroy {
  readonly types = REQUEST_TYPES;
  readonly hrEnabled = HR_ON_BEHALF.enabled;

  mode: RequestMode = 'self';
  type!: RequestTypeDef;
  columns: RequestColumn[] = [];
  displayedColumns: string[] = [];

  dataSource = new MatTableDataSource<any>([]);
  totalCount = 0;
  loading = false;
  search = new FormControl<string>('', { nonNullable: true });

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s && !this.type?.paged) this.dataSource.sort = s;
  }

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpService,
    private dialog: MatDialog,
    private alert: AlertService,
    private datePipe: DatePipe
  ) {}

  ngOnInit(): void {
    this.mode = (this.route.snapshot.data['mode'] as RequestMode) ?? 'self';
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((p) => {
      const t = requestType(p.get('type') ?? '');
      if (!t) {
        this.router.navigate(['/requests', ...(this.mode === 'hr' ? ['hr'] : []), 'leave']);
        return;
      }
      this.setType(t);
      // deep link "open the form with these values": /requests/overtime?add=1&workDate=2026-12-01
      const q = { ...this.route.snapshot.queryParams };
      if (q['add'] && this.canAdd) {
        delete q['add'];
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
        this.openForm(undefined, q);
      }
    });

    this.search.valueChanges.pipe(debounceTime(350), takeUntil(this.destroy$)).subscribe((s) => {
      if (this.type.paged) {
        if (this.paginator) this.paginator.firstPage();
        this.load();
      } else {
        this.dataSource.filter = s.trim().toLowerCase();
        this.paginator?.firstPage();
      }
    });

    // search across the visible columns
    this.dataSource.filterPredicate = (row, filter) =>
      this.columns.some((c) => String(this.raw(row, c) ?? '').toLowerCase().includes(filter));
    this.dataSource.sortingDataAccessor = (row, colId) => {
      const c = this.columns[+colId.replace('c', '')];
      const v = c ? this.raw(row, c) : row[colId];
      if (c?.kind === 'date') return this.toDate(v)?.getTime() ?? 0;
      return typeof v === 'string' ? v.toLowerCase() : v ?? '';
    };
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ------------------------------------------------------------------ permissions

  get canAdd(): boolean {
    return this.mode === 'self' || this.hrEnabled;
  }

  canEdit(row: any): boolean {
    return this.type.canEdit && !!this.type.api.update && this.canAdd && isOpenRequest(row);
  }

  canDelete(row: any): boolean {
    return this.canAdd && isOpenRequest(row);
  }

  // ------------------------------------------------------------------ actions

  add(): void {
    this.openForm();
  }

  edit(row: any): void {
    if (!this.type.api.getById) {
      this.openForm(row);
      return;
    }
    // fetch the full request (the list row may not carry every field)
    this.loading = true;
    this.http.GET(`${this.type.api.getById}/${row.id}`).subscribe((res) => {
      this.loading = false;
      const full = res.isSuccess && res.data && !Array.isArray(res.data) ? res.data : {};
      this.openForm({ ...row, ...full, id: row.id });
    });
  }

  async remove(row: any): Promise<void> {
    const ok = await this.alert.confirm('essRequests.confirmDelete', undefined, 'actions.delete', true);
    if (!ok) return;
    this.http.POST(this.type.api.delete, row.id).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.load();
    });
  }

  onPage(e: PageEvent): void {
    if (this.type.paged) this.load();
  }

  /** the request's data and all its approval steps (done, waiting and expected) */
  view(row: any): void {
    const data: RequestPreviewData = {
      title: this.mode === 'hr' ? this.type.hrTitle : this.type.title,
      items: this.columns.map((c) => {
        const key = this.cellKey(row, c);
        return { label: c.label, value: key ?? this.cell(row, c), status: c.kind === 'status' };
      }),
      entity: this.type.workflowEntity,
      id: row?.id ?? row?.Id,
    };
    this.dialog.open(RequestPreviewDialogComponent, { width: '760px', maxWidth: '96vw', data });
  }

  // ------------------------------------------------------------------ cells

  raw(row: any, c: RequestColumn): any {
    for (const k of c.keys) {
      const v = row?.[k];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return null;
  }

  /** display value for text / date / bool columns */
  cell(row: any, c: RequestColumn): string {
    const v = this.raw(row, c);
    if (v === null) return '—';
    if (c.kind === 'date') {
      const d = this.toDate(v);
      return d ? this.datePipe.transform(d, 'dd/MM/yyyy') ?? String(v) : String(v);
    }
    if (typeof v === 'object') return v.name ?? v.nameAr ?? '—';
    return String(v);
  }

  /** translated values (yes/no, visa types) */
  cellKey(row: any, c: RequestColumn): string | null {
    const v = this.raw(row, c);
    if (c.kind === 'bool') return v === true || v === 'true' ? 'shared.yes' : 'shared.no';
    if (v === 'ReentryVisa' || v === 'FinalExit') return `essRequests.visa.${v}`;
    if (v === 'Overtime' || v === 'OnCall') return `essRequests.otKind.${v}`;
    return null;
  }

  // ------------------------------------------------------------------ internals

  private setType(t: RequestTypeDef): void {
    this.type = t;
    this.columns = this.mode === 'hr' ? [...HR_ONLY_COLUMNS, ...t.columns] : t.columns;
    this.displayedColumns = [...this.columns.map((_, i) => `c${i}`), 'actions'];
    this.search.setValue('', { emitEvent: false });
    this.dataSource.filter = '';
    this.dataSource.data = [];
    if (this.paginator) this.paginator.pageIndex = 0;
    this.load();
  }

  load(): void {
    const t = this.type;
    const url = this.mode === 'hr' ? t.api.all : t.api.mine;
    const params: QueryParamDTO[] = [];
    if (t.paged) {
      params.push({ key: 'PageIndex', value: (this.paginator?.pageIndex ?? 0) + 1 });
      params.push({ key: 'PageSize', value: this.paginator?.pageSize ?? 10 });
      if (this.search.value.trim()) params.push({ key: 'SearchProperty', value: this.search.value.trim() });
    }
    this.loading = true;
    this.http.GET(url, params).subscribe((res) => {
      if (t !== this.type) return; // the user switched tabs meanwhile
      this.loading = false;
      const rows = res.isSuccess && Array.isArray(res.data) ? res.data : [];
      this.dataSource.data = rows;
      this.totalCount = t.paged ? res.dataPages?.total ?? rows.length : rows.length;
      if (!t.paged) {
        this.dataSource.paginator = this.paginator;
      } else {
        this.dataSource.paginator = null;
      }
      if (!res.isSuccess) this.alert.fromResponse(res);
    });
  }

  private openForm(record?: any, prefill?: any): void {
    const data: RequestFormData = { type: this.type, mode: this.mode, record, prefill };
    this.dialog
      .open(RequestFormDialogComponent, { data, width: '640px', maxWidth: '95vw', autoFocus: false })
      .afterClosed()
      .subscribe((saved) => saved && this.load());
  }

  private toDate(v: any): Date | null {
    if (!v) return null;
    const s = String(v);
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    return null;
  }
}
