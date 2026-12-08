import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DatePipe } from '@angular/common';
import {
  AfterViewInit,
  Component,
  inject,
  Injector,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormGroup, FormBuilder, FormControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { LeaveController } from 'src/base/APIs/LeaveController';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { BaseImageURL } from 'src/base/config/BaseURL';
import { ExportService } from 'src/app/services/business/export.service';

@Component({
  selector: 'app-leave-balance-all',
  templateUrl: './leave-balance-all.component.html',
  styleUrls: ['./leave-balance-all.component.scss'],
})
export class LeaveBalanceAllComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  imageBaseUrl : string;
  MatPaginatorSize: any = {
    length: 100,
    pageSize: 100,
    pageSizeOptions: [100,200, 500, 1000,5000],
  };
  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  dataSource: any[] = [];
  totalCount: number = 0;
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = [
    'NO.',
    'workerCodeID',
    'workerName',
    "joinDate",
    'leaveBalance',
  ];

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private exportService: ExportService,
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    this.GetAll();
  }

  ngAfterViewInit() {}

  initForm() {
    this.form = this.fb.group({
      searchProperty: new FormControl<string>(''),
      asOfDate: new FormControl<Date>(null),
      pageIndex: new FormControl<number>(1),
      pageSize: new FormControl<number>(this.initialPageSize),
    });
  }

  handlePaginator(paginator: any) {
    this.form.patchValue({
      pageIndex: paginator.pageIndex + 1,
      pageSize: paginator.pageSize,
    });
    this.GetAll();
  }

  GetAll() {
    var queryParams: QueryParamDTO[] = this.getQueryParams();
    this.httpService.GET(LeaveController.getVacationBalance,queryParams).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          this.dataSource = res.data;
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }

  getQueryParams(): QueryParamDTO[] {
    var queryParams: QueryParamDTO[] = [];

    if (this.form.value['searchProperty']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['searchProperty'],
      };
      queryParams.push(name);
    }

    var pageIndex: QueryParamDTO = {
      key: 'pageIndex',
      value: this.form.value['pageIndex'] ?? 1,
    };
    queryParams.push(pageIndex);


    var asOfDate: QueryParamDTO = {
      key: 'asOfDate',
      value: this.form.value['asOfDate'] ??"",
    };
    queryParams.push(asOfDate);



    var pageSize: QueryParamDTO = {
      key: 'pageSize',
      value: this.form.value['pageSize'] ?? this.initialPageSize,
    };
    queryParams.push(pageSize);

    // Sorting parameters
    if (
      this.form.value['sortKey'] != null &&
      this.form.value['sortDirection'] != null
    ) {
      var sortKey: QueryParamDTO = {
        key: 'SortProperty',
        value: this.form.value['sortKey'],
      };
      queryParams.push(sortKey);

      var sortDirection: QueryParamDTO = {
        key: 'IsAscending',
        value: this.form.value['sortDirection'] === 'asc' ? 'true' : 'false',
      };
      queryParams.push(sortDirection);
    }

    return queryParams;
  }

  announceSortChange(sortState: Sort) {
    this.GetAll();
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }
  exportExcel() {
    this.exportService.exportExcel('data-table', 'Attendance History.xlsx');
  }
}
