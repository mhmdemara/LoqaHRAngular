import { REQUEST_STATUS_COLORS } from 'src/base/config/brand';
import { Component, inject, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { ActionCommentDialogComponent } from '../action-comment-dialog/action-comment-dialog.component';

import { NavBadgeService } from 'src/app/services/layout/nav-badge.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { canReassignApprovals, openForwardDialog, openReassignDialog } from '../approval-shared/approval-shared';

@Component({
  selector: 'app-request-details',
  templateUrl: './request-details.component.html',
  styleUrls: ['./request-details.component.scss'],
})
export class RequestDetailsComponent extends BaseService implements OnInit {
  private navBadges = inject(NavBadgeService);
  id: any = null;
  type: any = null;
  /** Row of the approval inbox (passed through history.state by the list pages). */
  request: any = null;
  busy = false;
  readonly canReassign = canReassignApprovals(inject(AuthService));

  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private alert: AlertService,
    public dialog: MatDialog
  ) {
    super(injector);
  }

  ngOnInit() {
    this.request = history.state?.data;
    this.id = this.activatedRoute.snapshot.paramMap.get('id');
    this.type = this.activatedRoute.snapshot.paramMap.get('type');
    if (!this.request) {
      // opened directly (refresh / bookmark): the inbox row is not available any more
      this.back();
    }
  }

  get steps(): any[] {
    return this.request?.requestDetails?.steps ?? [];
  }

  /** Approve / reject buttons only for an open step of the inbox. */
  get canAct(): boolean {
    return this.request?.status === this.pendingApproval && !!this.request?.id;
  }

  isLastStep(step: any): boolean {
    return this.steps.indexOf(step) === this.steps.length - 1;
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
      case 'Skipped':
        return REQUEST_STATUS_COLORS.none;
      default:
        return REQUEST_STATUS_COLORS.none;
    }
  }

  openCommentDialog(action: 'Approve' | 'Reject') {
    this.dialog
      .open(ActionCommentDialogComponent, { width: '560px', maxWidth: '95vw', data: { action } })
      .afterClosed()
      .subscribe((comment: string) => {
        if (comment) this.act(action, comment);
      });
  }

  private act(action: 'Approve' | 'Reject', comment: string) {
    this.busy = true;
    const url = action === 'Approve' ? WorkflowApprovalController.approveStep : WorkflowApprovalController.rejectStep;
    // FIX: the step to act on is the inbox row itself (the old code reversed the steps array in place)
    this.httpService.POST(url, { stepInstanceId: this.request.id, comment }).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, action === 'Approve' ? 'pendingRequests.approvedMsg' : 'pendingRequests.rejectedMsg')) {
        this.navBadges.refresh();
        this.back();
      }
    });
  }

  /** The approver hands his own waiting step to someone else (reason required). */
  async forward(): Promise<void> {
    const label = [this.request?.requestDetails?.title, this.request?.requestDetails?.userName].filter((x) => x).join(' · ');
    if (await openForwardDialog(this.dialog, { id: this.request.id, label })) {
      this.navBadges.refresh();
      this.back();
    }
  }

  /** HR / admin: give the waiting step to another approver */
  async reassign(): Promise<void> {
    const label = [this.request?.requestDetails?.title, this.request?.requestDetails?.userName].filter((x) => x).join(' · ');
    if (await openReassignDialog(this.dialog, [{ id: this.request.id, assignee: this.request.assignedToUserName, label }])) {
      this.navBadges.refresh();
      this.back();
    }
  }

  back() {
    this.router.navigateByUrl('request-management/pending-requests-list');
  }
}
