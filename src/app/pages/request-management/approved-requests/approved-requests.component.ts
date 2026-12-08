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
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { LeaveRequestDetailsComponent } from '../../leave-management/leave-requests-list/leave-request-details/leave-request-details.component';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseImageURL } from 'src/base/config/BaseURL';
import { WorkflowState } from 'src/base/enums/WorkflowState';
import { ExportService } from 'src/app/services/business/export.service';

@Component({
  selector: 'app-approved-requests',
  templateUrl: './approved-requests.component.html',
  styleUrls: ['./approved-requests.component.scss'],
})
export class ApprovedRequestsComponent
  extends BaseService
  implements OnInit, AfterViewInit {
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;
  stateOptions = [
    { name: 'Approved', value: WorkflowState.Approved },
    { name: 'Rejected', value: WorkflowState.Rejected },
  ];
  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  dataSource: any[] = [];
  totalCount: number = 0;
  imageBaseUrl: string;
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = ['requestInfo', 'userName', 'attachment', 'actions'];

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
    this.GetAll();
  }

  ngAfterViewInit() { }

  initForm() {
    this.form = this.fb.group({
      searchKey: new FormControl<string>(''),
      pageIndex: new FormControl<number>(1),
      workflowState: new FormControl<number | null>(null),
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
    this.httpService
      .GET(WorkflowApprovalController.getApprovedTrans, queryParams)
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

  exportExcel() {
    this.exportService.exportExcel('data-table', 'All Approved Requests.xlsx');
  }
  viewDetails(dto: any) {
    this.router.navigate([`/request-management/request-details/${dto.workflowInstance.targetEntity}/${dto.workflowInstance.targetEntityId}`], {
      state: { data: dto }
    });
  }

  announceSortChange(sortState: Sort) {
    this.GetAll();
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }
  getQueryParams(): QueryParamDTO[] {
    var queryParams: QueryParamDTO[] = [];

    if (this.form.value['searchKey']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['searchKey'],
      };
      queryParams.push(name);
    }


    if (this.form.value['workflowState']) {
      var workflowState: QueryParamDTO = {
        key: 'workflowState',
        value: this.form.value['workflowState'],
      };
      queryParams.push(workflowState);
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
  reset() {
    this.form.reset();
    this.GetAll();
  }
}
