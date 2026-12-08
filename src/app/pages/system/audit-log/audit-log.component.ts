import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { AuditLogController } from 'src/base/APIs/AuditLogController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { FieldChange, parseChanges, utc } from '../system.utils';

interface AuditRow {
  id: number;
  entityName: string;
  entityId?: string;
  action: 'Added' | 'Modified' | 'Deleted';
  changes: string;
  userId?: number;
  userName?: string;
  ipAddress?: string;
  path?: string;
  createdAt: string;
}

/**
 * /system/audit-log — who changed what and when (written by the API on every save).
 * Filters run on the server (paged); a row opens its field-by-field changes.
 */
@Component({
  selector: 'app-audit-log',
  templateUrl: './audit-log.component.html',
  styleUrls: ['./audit-log.component.scss'],
})
export class AuditLogComponent implements OnInit {
  form: FormGroup;
  rows: AuditRow[] = [];
  total = 0;
  pageIndex = 0;
  pageSize = 50;
  loading = false;
  entityNames: string[] = [];
  readonly actions = ['Added', 'Modified', 'Deleted'];
  displayedColumns = ['createdAt', 'userName', 'entityName', 'entityId', 'action', 'fields', 'open'];

  selected: AuditRow | null = null;
  selectedChanges: FieldChange[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;

  constructor(private fb: FormBuilder, private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      entityName: [''],
      action: [''],
      entityId: [''],
      fromDate: [''],
      toDate: [''],
      search: [''],
    });
    this.http.GET(AuditLogController.entityNames).subscribe((res) => {
      if (res.isSuccess) this.entityNames = res.data ?? [];
    });
    this.load();
  }

  utc = utc;

  load() {
    const f = this.form.value;
    const params: QueryParamDTO[] = [
      { key: 'pageIndex', value: this.pageIndex + 1 },
      { key: 'pageSize', value: this.pageSize },
      { key: 'entityName', value: f.entityName },
      { key: 'action', value: f.action },
      { key: 'entityId', value: (f.entityId ?? '').trim() },
      { key: 'fromDate', value: f.fromDate },
      { key: 'toDate', value: f.toDate },
      { key: 'search', value: (f.search ?? '').trim() },
    ] as QueryParamDTO[];
    this.loading = true;
    this.http.GET(AuditLogController.getAll, params).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.rows = res.data ?? [];
      this.total = res.dataPages?.total ?? this.rows.length;
    });
  }

  applyFilters() {
    this.pageIndex = 0;
    this.paginator?.firstPage();
    this.load();
  }

  reset() {
    this.form.reset({ entityName: '', action: '', entityId: '', fromDate: '', toDate: '', search: '' });
    this.applyFilters();
  }

  page(e: PageEvent) {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.load();
  }

  fieldCount(row: AuditRow) {
    return parseChanges(row.changes).length;
  }

  /** "the history of this record": same entity + id */
  history(row: AuditRow) {
    this.form.patchValue({ entityName: row.entityName, entityId: row.entityId ?? '', action: '', search: '' });
    this.selected = null;
    this.applyFilters();
  }

  open(row: AuditRow) {
    this.selected = row;
    this.selectedChanges = parseChanges(row.changes);
  }

  close() {
    this.selected = null;
  }
}
