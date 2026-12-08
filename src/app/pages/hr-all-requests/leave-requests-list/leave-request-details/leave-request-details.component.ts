import { REQUEST_STATUS_COLORS } from 'src/base/config/brand';
import { DatePipe } from '@angular/common';
import { Component, inject, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActionCommentDialogComponent } from 'src/app/pages/request-management/action-comment-dialog/action-comment-dialog.component';
import { LeaveController } from 'src/base/APIs/LeaveController';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { AlertService } from 'src/base/services/alert.service';

import { NavBadgeService } from 'src/app/services/layout/nav-badge.service';

@Component({
  selector: 'app-leave-request-details',
  templateUrl: './leave-request-details.component.html',
  styleUrls: ['./leave-request-details.component.scss'],
})
export class LeaveRequestDetailsComponent
  extends BaseService
  implements OnInit
{
  private navBadges = inject(NavBadgeService);
  id: any = null;
  type: any = null;
  request: any = null;
  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private datePipe: DatePipe,
    public dialog: MatDialog,
    private alert: AlertService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.getRouteSnapshot();
  }

  getRouteSnapshot() {
    this.id = this.activatedRoute.snapshot.paramMap.get('id');
    if (this.id == 'new') {
    } else {
      //Get user by id endpoint
      this.getLeaveRequestById();
    }
  }

  getLeaveRequestById() {
    // this.spinnerService.show();
    var queryParams: QueryParamDTO[] = [{ key: 'id', value: this.id }];
    this.httpService.GET(LeaveController.getbyid, queryParams).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.request = res.data;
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

  isLastStep(step: any): boolean {
    return (
      this.request?.steps.indexOf(step) ===
      this.request?.steps.length - 1
    );
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'Approved':
        return 'assets/images/statuses/done.png';
      case 'Pending':
        return 'assets/images/statuses/pending.png';
      case 'Rejected':
        return 'assets/images/statuses/rejected.png';

      default:
        return '';
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Approved':
        return REQUEST_STATUS_COLORS.approved;
      case 'PendingApproval':
        return REQUEST_STATUS_COLORS.pending;
      case 'Rejected':
        return REQUEST_STATUS_COLORS.rejected;
      case 'Submitted':
        return REQUEST_STATUS_COLORS.info;
      default:
        return '';
    }
  }

  openCommentDialog(action: 'Approve' | 'Reject') {
    this.dialog
      .open(ActionCommentDialogComponent, { width: '560px', maxWidth: '95vw', data: { action } })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        if (dto) {
          if (action == 'Approve') this.approve(dto);
          else if (action == 'Reject') this.reject(dto);
        }
      });
  }

  approve(comment: string) {
    this.act(WorkflowApprovalController.approveStep, comment, 'pendingRequests.approvedMsg');
  }

  reject(comment: string) {
    this.act(WorkflowApprovalController.rejectStep, comment, 'pendingRequests.rejectedMsg');
  }

  private act(url: string, comment: string, successKey: string) {
    const stepInstanceId = this.getLastPendingStep();
    if (!stepInstanceId) {
      this.alert.error('pendingRequests.noPendingStep');
      return;
    }
    this.httpService.POST(url, { stepInstanceId, comment }).subscribe((res) => {
      if (this.alert.fromResponse(res, successKey)) {
        this.navBadges.refresh();
        this.back();
      }
    });
  }

  /** Latest step waiting for approval (copy before reverse: Array.reverse() mutates the list on screen). */
  getLastPendingStep() {
    const record = [...(this.request?.steps ?? [])]
      .reverse()
      .find((x: any) => x.status == 'PendingApproval');
    return record ? record['id'] : null;
  }

  back() {
    this.router.navigateByUrl('request-management/pending-requests-list');
  }
}
