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
import { LeaveRequestDetailsComponent } from '../../leave-management/leave-requests-list/leave-request-details/leave-request-details.component';
import { ExportService } from 'src/app/services/business/export.service';

@Component({
  selector: 'app-team-leave-requests-list',
  templateUrl: './team-leave-requests-list.component.html',
  styleUrls: ['./team-leave-requests-list.component.scss'],
})
export class TeamLeaveRequestsListComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;
  dataSource: any[] = [];
  leaveTypes: any[] = [];
  totalCount: number = 0;
  
  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = [
    'NO.',
    //'user',
    'leaveDate',
    'leaveType',
    'createdOn',
    'image',
    'status',
    'comments',
    'approvedBy',
    'approvedOn',
    'actions',
  ];
  imageBaseUrl: string;

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private exportService: ExportService,
    private datePipe: DatePipe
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
    this.GetAll();
  }

  GetAll() {
    // this.spinnerService.show();
    var queryParams: QueryParamDTO[] = this.getQueryParams();

    this.httpService.GET(LeaveController.getLeaveByManager, queryParams).subscribe({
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
    this.dialog
      .open(LeaveRequestDetailsComponent, { data: dto })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {});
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

  exportExcel() {
    this.exportService.exportExcel('data-table', 'Team Attendance History.xlsx');
  }
  announceSortChange(sortState: Sort) {
    this.GetAll();
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }

  reset() {
    this.form.reset();
    this.GetAll();
  }
}
