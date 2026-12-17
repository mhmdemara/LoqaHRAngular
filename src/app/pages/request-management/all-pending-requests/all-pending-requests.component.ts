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
import { ApprovalFilters, ApprovalFiltersComponent, approvalFilterParams } from '../approval-shared/approval-shared';
import { ExportService } from 'src/app/services/business/export.service';
import { openReassignDialog } from '../approval-shared/approval-shared';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-all-pending-requests',
  templateUrl: './all-pending-requests.component.html',
  styleUrls: ['./all-pending-requests.component.scss'],
})
export class AllPendingRequestsComponent
  extends BaseService
  implements OnInit, AfterViewInit {
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;

  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  dataSource: any[] = [];
  totalCount: number = 0;
  imageBaseUrl: string;
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('filtersBar') filtersBar?: ApprovalFiltersComponent;
  filters: ApprovalFilters = {};
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = ['select', 'requestInfo', 'assignedToUserName', 'userName', 'actions'];
  /** step instances ticked for a bulk reassign */
  selected = new Set<number>();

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
    // opened from a dashboard: ?type=<request type> and / or ?assignee=<approver user id>
    const q = this.activatedRoute?.snapshot.queryParamMap;
    const assignee = Number(q?.get('assignee')) || null;
    if (q?.get('type') || assignee) this.filters = { targetEntity: q?.get('type') || null, assignedToUserId: assignee };
    this.GetAll();
  }

  ngAfterViewInit() {
    // show the dashboard's filter in the filter bar
    if (this.filtersBar && (this.filters.targetEntity || this.filters.assignedToUserId)) {
      setTimeout(() => (this.filtersBar!.v = { ...this.filtersBar!.v, ...this.filters }));
    }
  }

  initForm() {
    this.form = this.fb.group({
      searchKey: new FormControl<string>(''),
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
    this.httpService
      .GET(WorkflowApprovalController.allPendingRequests, queryParams)
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            //this.spinnerService.hide();
            //this.swalService.alertWithSuccess(res.message ?? '');
            this.dataSource = res.data;
            this.selected.clear();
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
    this.exportService.exportExcel('data-table', 'All Pending Requests.xlsx');
  }
  
  // ------------------------------------------------------------ reassign (HR / admin)

  toggle(row: any, on: boolean): void {
    if (on) this.selected.add(row.id);
    else this.selected.delete(row.id);
  }

  get allSelected(): boolean {
    return !!this.dataSource?.length && this.dataSource.every((r: any) => this.selected.has(r.id));
  }

  toggleAll(on: boolean): void {
    this.selected.clear();
    if (on) this.dataSource.forEach((r: any) => this.selected.add(r.id));
  }

  private target(r: any) {
    const type = r.workflowInstance?.targetEntity ? this.injector.get(TranslateService).instant('workflow.targetEntities.' + r.workflowInstance.targetEntity) : '';
    return { id: r.id, assignee: r.assignedToUserName, label: [type, r.requestDetails?.userName].filter((x) => x).join(' · ') };
  }

  async reassign(row: any): Promise<void> {
    if (await openReassignDialog(this.dialog, [this.target(row)])) this.GetAll();
  }

  async reassignSelected(): Promise<void> {
    const rows = this.dataSource.filter((r: any) => this.selected.has(r.id));
    if (rows.length && (await openReassignDialog(this.dialog, rows.map((r: any) => this.target(r))))) this.GetAll();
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
  onFilters(f: ApprovalFilters): void {
    this.filters = f;
    this.form.patchValue({ pageIndex: 1 });
    if (this.paginator) this.paginator.pageIndex = 0;
    this.GetAll();
  }

  getQueryParams(): QueryParamDTO[] {
    var queryParams: QueryParamDTO[] = [...approvalFilterParams(this.filters)];

    if (this.form.value['searchKey']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['searchKey'],
      };
      queryParams.push(name);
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
