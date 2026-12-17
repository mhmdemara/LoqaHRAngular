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
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseImageURL } from 'src/base/config/BaseURL';
import { ExportService } from 'src/app/services/business/export.service';
import { AlertService } from 'src/base/services/alert.service';
import { ActionCommentDialogComponent } from '../action-comment-dialog/action-comment-dialog.component';

import { ApprovalFilters, ApprovalFiltersComponent, approvalFilterParams, openForwardDialog } from '../approval-shared/approval-shared';
import { NavBadgeService } from 'src/app/services/layout/nav-badge.service';

@Component({
  selector: 'app-pending-requests-for-action',
  templateUrl: './pending-requests-for-action.component.html',
  styleUrls: ['./pending-requests-for-action.component.scss'],
})
export class PendingRequestsForActionComponent
  extends BaseService
  implements OnInit, AfterViewInit {
  private navBadges = inject(NavBadgeService);
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;

  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  dataSource: any[] = [];
  totalCount: number = 0;
  busyId: number | null = null;
  imageBaseUrl: string;
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('filtersBar') filtersBar?: ApprovalFiltersComponent;
  filters: ApprovalFilters = {};
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = ['select', 'requestInfo', 'userName', 'attachment', 'actions'];
  /** step instances ticked for a bulk approve / reject */
  selected = new Set<number>();
  bulkBusy = false;

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private exportService: ExportService,
    private datePipe: DatePipe,
    private alert: AlertService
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

  exportExcel() {
    this.exportService.exportExcel('data-table', this.alert.t('nav.items.pendingApprovals') + '.xlsx');
  }

  GetAll() {
    var queryParams: QueryParamDTO[] = this.getQueryParams();
    this.httpService
      .GET(WorkflowApprovalController.pendingForApprove, queryParams)
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            //this.spinnerService.hide();
            //this.swalService.alertWithSuccess(res.message ?? '');
            this.dataSource = res.data;
            this.totalCount = res.dataPages?.total;
            this.selected.clear();
          } else {
            this.dataSource = [];
            this.totalCount = 0;
            this.alert.fromResponse(res);
          }
        },
      });
  }

  approve(dto: any) {
    this.openCommentDialog(dto, 'Approve');
  }

  Reject(dto: any) {
    this.openCommentDialog(dto, 'Reject');
  }

  private openCommentDialog(dto: any, action: 'Approve' | 'Reject') {
    this.dialog
      .open(ActionCommentDialogComponent, { width: '560px', maxWidth: '95vw', data: { action } })
      .afterClosed()
      .subscribe((comment: string) => {
        if (!comment) return;
        const url = action === 'Approve' ? WorkflowApprovalController.approveStep : WorkflowApprovalController.rejectStep;
        this.busyId = dto.id;
        this.httpService.POST(url, { stepInstanceId: dto.id, comment }).subscribe((res) => {
          this.busyId = null;
          if (this.alert.fromResponse(res, action === 'Approve' ? 'pendingRequests.approvedMsg' : 'pendingRequests.rejectedMsg')) {
            this.navBadges.refresh();
            this.filtersBar?.reload();
            this.GetAll();
          }
        });
      });
  }

  // ------------------------------------------------------------ bulk approve / reject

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

  /** one comment for every selected request; each is approved / rejected with the usual checks */
  bulk(action: 'Approve' | 'Reject'): void {
    const ids = [...this.selected];
    if (!ids.length) return;
    this.dialog
      .open(ActionCommentDialogComponent, { width: '560px', maxWidth: '95vw', data: { action, count: ids.length } })
      .afterClosed()
      .subscribe((comment: string) => {
        if (!comment) return;
        this.bulkBusy = true;
        this.httpService.POST(WorkflowApprovalController.bulkAction, { stepInstanceIds: ids, action, comment }).subscribe((res) => {
          this.bulkBusy = false;
          const r = res?.data ?? res?.error;
          const ok = r?.succeeded ?? 0;
          const failed = r?.failed ?? 0;
          if (ok > 0 && failed === 0) {
            this.alert.success(action === 'Approve' ? 'bulkApproval.approvedAll' : 'bulkApproval.rejectedAll', { n: ok });
          } else if (ok > 0) {
            const reasons = (r?.items ?? []).filter((i: any) => !i.succeeded).map((i: any) => i.message).filter((m: string) => m);
            this.alert.error(this.alert.t('bulkApproval.partial', { ok, failed }), [...new Set<string>(reasons)]);
          } else {
            this.alert.fromResponse(res);
          }
          this.navBadges.refresh();
          this.filtersBar?.reload();
          this.GetAll();
        });
      });
  }

  /** The approver hands his own waiting step to someone else (reason required). */
  async forward(row: any): Promise<void> {
    const label = [row?.requestDetails?.title, row?.requesterUserName].filter((x: any) => x).join(' · ');
    if (await openForwardDialog(this.dialog, { id: row.id, label })) {
      this.selected.delete(row.id);
      this.navBadges.refresh();
      this.GetAll();
    }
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
