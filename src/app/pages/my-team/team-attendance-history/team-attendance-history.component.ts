import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DatePipe } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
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
import { ExportService } from 'src/app/services/business/export.service';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { AttendanceController } from 'src/base/APIs/AttendanceController';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { Months } from 'src/base/data/Months';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-team-attendance-history',
  templateUrl: './team-attendance-history.component.html',
  styleUrls: ['./team-attendance-history.component.scss'],
})
export class TeamAttendanceHistoryComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  MatPaginatorSize: any = {
    length: 100,
    pageSize: 100,
    pageSizeOptions: [200, 500, 1000, 3000],
  };
  dataSource: any[] = [];
  totalCount: number = 0;
  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  sortActive: string = '';
  sortDirection: 'asc' | 'desc' | '' = '';
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;
  displayedColumns: string[] = [
    'NO.',
    'workerCodeID',
    'workerName',
    'managerName',
    'date',
    'day',
    'checkInTime',
    'checkOutTime',
    'workingHours',
    'status',
    'actions',
  ];

  thisYear: number = 0;
  selectedMonth: Date = new Date();

  years: any[] = [];
  months: any[] = Months;

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private cd: ChangeDetectorRef,
    private directionService: DirectionService,
    private exportService: ExportService
  ) {
    super(injector);
    this.chosenYearHandler();
  }

  chosenYearHandler() {
    this.thisYear = new Date().getFullYear();
    for (let index = 0; index < 10; index++) {
      this.years.push(this.thisYear - index);
    }
  }

  ngOnInit() {
    this.initForm();
    this.handlePaginator(this.paginator);
  }

  ngAfterViewInit() {
    // Initialize sort if needed
    if (this.sort) {
      this.sort.sortChange.subscribe(() => {
        this.handleSort(this.sort);
      });
    }
  }

  initForm() {
    this.form = this.fb.group({
      name: new FormControl<string>(''),
      fromDate: new FormControl<Date>(null),
      toDate: new FormControl<Date>(null),
      month: new FormControl<number>(new Date().getMonth() + 1),
      year: new FormControl<any>(this.years[0]),
      pageIndex: new FormControl<number>(1),
      day: new FormControl<number>(0),
      directOnly: new FormControl<boolean>(false),
      pageSize: new FormControl<number>(this.initialPageSize),
      sortKey: new FormControl<string>(''),
      sortDirection: new FormControl<string>(''),
    });

    this.form.updateValueAndValidity();
    this.cd.detectChanges();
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
    // this.spinnerService.show();
    this.httpService
      .GET(AttendanceController.GetMyTeamHistory, queryParams)
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            //this.spinnerService.hide();
            //this.swalService.alertWithSuccess(res.message ?? '');
            this.dataSource = res.data;
            this.totalCount = res.dataPages?.total;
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

  handleSort(sort: Sort) {
    this.sortActive = sort.active;
    this.sortDirection = sort.direction as 'asc' | 'desc' | '';

    // Update form with sort values
    this.form.patchValue({
      sortKey: sort.active,
      sortDirection: sort.direction,
    });

    // Reset to first page when sorting changes
    if (this.paginator) {
      this.paginator.pageIndex = 0;
    }

    this.GetAll();
  }

  announceSortChange(sortState: Sort) {
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }

  getQueryParams(): QueryParamDTO[] {
    var queryParams: QueryParamDTO[] = [];
    var month: QueryParamDTO = {
      key: 'Month',
      value: '',
    };
    if (this.form.value['month']) {
      month.value = this.form.value['month'];
    } else {
      month.value = new Date().getMonth() + 1;
    }
    queryParams.push(month);

    var year: QueryParamDTO = {
      key: 'Year',
      value: '',
    };
    if (this.form.value['year']) {
      year.value = this.form.value['year'];
    } else {
      year.value = new Date().getFullYear();
    }
    queryParams.push(year);

    if (this.form.value['name']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['name'],
      };
      queryParams.push(name);
    }

    // default: the whole team under the manager, every level
    if (this.form.value['directOnly']) queryParams.push({ key: 'DirectOnly', value: true as any });

    if (this.form.value['day']) {
      var day: QueryParamDTO = {
        key: 'day',
        value: this.form.value['day'],
      };
      queryParams.push(day);
    }

    var pageIndex: QueryParamDTO = {
      key: 'PageIndex',
      value: this.form.value['pageIndex'] ?? 1,
    };
    queryParams.push(pageIndex);

    var pageSize: QueryParamDTO = {
      key: 'PageSize',
      value: this.form.value['pageSize'] ?? this.initialPageSize,
    };
    queryParams.push(pageSize);

    // Sorting parameters
    if (this.form.value['sortKey'] != null) {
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

  exportExcel() {
    this.exportService.exportExcel('data-table', 'Attendance History.xlsx');
  }

  exportEXCEL() {
    // this.spinnerService.show();
    this.httpService.GET(AttendanceController.exportToExcel).subscribe({
      next: (res: any) => {
        //this.spinnerService.hide();
        //this.swalService.alertWithSuccess(res.message ?? '');
        const blob = new Blob([res], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'All attendance history.xlsx';
        link.click();

        // Clean up
        window.URL.revokeObjectURL(url);
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }
}
