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
  selector: 'app-leave-requests-all',
  templateUrl: './leave-requests-all.component.html',
  styleUrls: ['./leave-requests-all.component.scss'],
})
export class LeaveRequestsAllComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  imageBaseUrl : string;
  MatPaginatorSize: any = {
    length: 100,
    pageSize: 100,
    pageSizeOptions: [100,200, 500, 1000,5000 , 10000],
  };
  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  dataSource: any[] = [];
  
  leaveTypes: any[] = [];
  totalCount: number = 0;
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = [
    'NO.',
    'workerCodeID',
    'workerName',
    'fromDate',
    'toDate',
    'deductedDays',
    'totalAcualDays',
    'leaveType',
    'image',
    'status',
    //'createdOn',
    //'user',
    //'leaveDate',
    //'comments',
    //'approvedBy',
    //'approvedOn',
    'actions',
  ];

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private exportService: ExportService,
  ) {
    super(injector);
  }

  ngOnInit() {
    this.imageBaseUrl = BaseImageURL;
    
    this.initForm();
    this.getAllLeaveTypes();
    this.GetAll();
  }

  ngAfterViewInit() {}

  initForm() {
    this.form = this.fb.group({
      name: new FormControl<string>(''),
      isPublic: new FormControl<number[]>([]),
      fromDate: new FormControl<Date>(null),
      leaveTypeId: new FormControl<number>(null),
      toDate: new FormControl<Date>(null),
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
    // var data = {
    //   sort: {
    //     sortKey: this.sort && this.sort.active ? this.sort.active : '',
    //     sortDirection:
    //       this.sort && this.sort.direction ? this.sort.direction : '',
    //   },
    //   paging: {
    //     pageIndex: this.paginator.pageIndex ?? 0,
    //     pageSize: this.paginator.pageSize ?? 10,
    //   },
    //   searchKey: this.form?.value['searchKey'] ?? '',
    //   fromDate: this.form?.value['fromDate']
    //     ? this.datePipe.transform(this.form?.value['fromDate'], 'yyyy-MM-dd')
    //     : null,
    //   toDate: this.form?.value['toDate']
    //     ? this.datePipe.transform(this.form?.value['toDate'], 'yyyy-MM-dd')
    //     : null,
    //   isPublic: this.form?.value['isPublic'] ?? [],
    // };
    // this.spinnerService.show();
    var queryParams: QueryParamDTO[] = this.getQueryParams();
    this.httpService.GET(LeaveController.getAllLeaveRequests,queryParams).subscribe({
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


  getAllLeaveTypes() {
    // this.spinnerService.show();
    this.httpService.GET(LeaveController.getLeaveTypes).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.leaveTypes = res.data;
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


  CancelLeaveRequest(dto: any) {
    var queries: any = { 'id': dto.id };
    this.httpService.POST(LeaveController.CancelLeaveRequest, queries).subscribe({
      next: (res: any) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.GetAll();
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

  DeleteLeaveRequest(dto: any) {
    var queries: any = { 'id': dto.id };
    this.httpService.POST(LeaveController.deleteLeaveRequest, dto.id).subscribe({
      next: (res: any) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.GetAll();
        } else {
          //this.spinnerService.show();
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

    if (this.form.value['name']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['name'],
      };
      queryParams.push(name);
    }


    if (this.form.value['leaveTypeId']) {
      var leaveTypeId: QueryParamDTO = {
        key: 'leaveTypeId',
        value: this.form.value['leaveTypeId'],
      };
      queryParams.push(leaveTypeId);
    }

    if (this.form.value['fromDate']) {
      var fromDate: QueryParamDTO = {
        key: 'fromDate',
        value: this.form.value['fromDate'],
      };
      queryParams.push(fromDate);
    }

    if (this.form.value['toDate']) {
      var toDate: QueryParamDTO = {
        key: 'toDate',
        value: this.form.value['toDate'],
      };
      queryParams.push(toDate);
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
  viewDetails(dto: any) {
    // this.dialog
    //   .open(LeaveRequestDetailsComponent, { data: dto })
    //   .afterClosed()
    //   .pipe()
    //   .subscribe((dto: any) => {});
    this.router.navigateByUrl(`/hr/leave-request-details/${dto.id}`);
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
  reset() {
    this.form.reset();
    this.GetAll();
  }
}
