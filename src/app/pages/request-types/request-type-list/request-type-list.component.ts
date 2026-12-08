import { Component, Injector, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Subscription } from 'rxjs';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RequestTypeDef, RequestTypeField, REQUEST_TYPES, RequestTypeKey } from '../request-types.config';
import { AddEditRequestTypeComponent } from './add-edit-request-type/add-edit-request-type.component';

/** /request-types/:type -> list of leave / travel / training / resignation / loan / expense types. */
@Component({
  selector: 'app-request-type-list',
  templateUrl: './request-type-list.component.html',
  styleUrls: ['./request-type-list.component.scss'],
})
export class RequestTypeListComponent extends BaseService implements OnInit, OnDestroy {
  MatPaginatorSize: any = MatPaginatorSize;
  def: RequestTypeDef;
  columns: RequestTypeField[] = [];
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<any>([]);
  loading = false;
  searchKey = '';

  private sub?: Subscription;

  @ViewChild(MatSort) set sort(sort: MatSort) {
    if (sort) this.dataSource.sort = sort;
  }
  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator) {
    if (paginator) this.dataSource.paginator = paginator;
  }

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private alert: AlertService
  ) {
    super(injector);
    // search in every shown column (numbers / yes-no included)
    this.dataSource.filterPredicate = (row, filter) =>
      this.columns.some((c) => String(row?.[c.key] ?? '').toLowerCase().includes(filter));
  }

  ngOnInit() {
    // the same component serves every type: reload when the :type changes
    this.sub = this.activatedRoute.paramMap.subscribe((params) => {
      const def = REQUEST_TYPES[params.get('type') as RequestTypeKey];
      if (!def) {
        this.router.navigateByUrl('/dashboard');
        return;
      }
      this.def = def;
      this.columns = def.fields.filter((f) => f.column);
      this.displayedColumns = ['NO.', ...this.columns.map((c) => c.key), 'actions'];
      this.searchKey = '';
      this.dataSource.filter = '';
      this.dataSource.data = [];
      this.GetAll();
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  GetAll() {
    const def = this.def;
    this.loading = true;
    this.httpService.GET(def.api.getall).subscribe((res) => {
      if (def !== this.def) return; // the user switched type meanwhile
      this.loading = false;
      if (res.isSuccess) {
        this.dataSource.data = res.data ?? [];
      } else {
        this.alert.fromResponse(res);
      }
    });
  }

  applyFilter(value: string) {
    this.searchKey = value;
    this.dataSource.filter = (value ?? '').trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }

  optionLabel(field: RequestTypeField, value: any): string {
    return field.options?.find((o) => o.value === value)?.label ?? String(value ?? '');
  }

  createObject() {
    this.openDialog(null);
  }

  edit(dto: any) {
    this.openDialog(dto);
  }

  private openDialog(dto: any) {
    this.dialog
      .open(AddEditRequestTypeComponent, {
        data: { def: this.def, item: dto, existing: this.dataSource.data },
        width: '720px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((saved: any) => {
        if (saved) this.GetAll();
      });
  }

  async remove(dto: any) {
    const name = dto?.[this.def.nameKey] ?? '';
    if (!(await this.alert.confirm('requestTypes.confirmDelete', { name }, 'actions.delete', true))) return;
    this.httpService.POST(this.def.api.delete, dto.id).subscribe((res) => {
      if (res.isSuccess) {
        this.alert.success('shared.deletedSuccessfully');
        this.GetAll();
      } else {
        // e.g. "used in leave requests": translated title + the server reason
        this.alert.error('requestTypes.errors.deleteFailed', res.message ? [this.alert.t(res.message)] : null);
      }
    });
  }
}
