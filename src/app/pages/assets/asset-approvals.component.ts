import { Component, OnInit } from '@angular/core';
import { AuthService } from 'src/app/services/business/auth.service';
import { AssetController } from 'src/base/APIs/AssetController';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AssetPendingApproval } from './assets.models';

/**
 * /assets/approvals — asset changes waiting for an approver (the approvers come from the workflow
 * "Asset change request"). Everyone sees what waits for him; admin / ITSupport / HR can look up any approver by e-mail.
 * Approve / reject use the normal workflow steps, so the request also shows in "Pending approvals".
 */
@Component({
  selector: 'app-asset-approvals',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="filters">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="canQueryOthers">
            <mat-label>{{ 'assets.approvals.approverEmail' | translate }}</mat-label>
            <input matInput type="email" [(ngModel)]="email" (keyup.enter)="load()" dir="ltr" [placeholder]="'assets.approvals.mine' | translate" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="button" (click)="load()"><mat-icon>refresh</mat-icon>{{ 'actions.search' | translate }}</button>
        </div>
        <div class="ess-note m-b-12" *ngIf="viewingOther">{{ 'assets.approvals.otherNote' | translate }}</div>

        <div class="empty" *ngIf="!loading && !rows.length">{{ 'assets.approvals.empty' | translate }}</div>
        <div class="approval-card" *ngFor="let s of rows">
          <div class="head">
            <div>
              <strong dir="ltr">{{ s.request?.assetId }}</strong> {{ s.request?.assetName }}
              <div class="muted-text"><small>{{ 'assets.approvals.requestedBy' | translate }} {{ s.requesterName || s.request?.requesterName }} · {{ s.request?.createdAt | date: 'short' }}</small></div>
            </div>
            <div class="nowrap">
              <span class="ess-chip success" *ngIf="s.request?.isNewAsset">{{ 'assets.newAsset' | translate }}</span>
              <span class="ess-chip muted m-l-8">{{ 'assets.approvals.step' | translate: { n: s.stepOrder } }}</span>
              <span class="ess-chip danger m-l-8" *ngIf="s.isOverdue">{{ 'assets.approvals.overdue' | translate }}</span>
              <span class="ess-chip m-l-8" *ngIf="s.isDelegated">{{ 'assets.approvals.delegated' | translate }}</span>
            </div>
          </div>
          <table class="changes" *ngIf="s.request">
            <tr><th>{{ 'assets.approvals.field' | translate }}</th><th>{{ 'assets.approvals.from' | translate }}</th><th>{{ 'assets.approvals.to' | translate }}</th></tr>
            <tr *ngFor="let c of s.request.changes">
              <td>{{ 'assets.change.' + c.field | translate }}</td>
              <td class="from">{{ c.from || '—' }}</td>
              <td class="to">{{ c.to || '—' }}</td>
            </tr>
          </table>
          <div class="muted-text m-t-8" *ngIf="s.request?.reason && !s.request?.isNewAsset">{{ s.request?.reason }}</div>
          <div class="acts" *ngIf="!viewingOther">
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="flex-1">
              <mat-label>{{ 'assets.approvals.comment' | translate }}</mat-label>
              <input matInput [(ngModel)]="comments[s.stepId]" maxlength="500" />
            </mat-form-field>
            <button mat-flat-button color="primary" type="button" (click)="act(s, true)" [disabled]="busy"><mat-icon>check</mat-icon>{{ 'actions.approve' | translate }}</button>
            <button mat-stroked-button color="warn" type="button" (click)="act(s, false)" [disabled]="busy"><mat-icon>close</mat-icon>{{ 'actions.reject' | translate }}</button>
          </div>
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./assets.scss'],
})
export class AssetApprovalsComponent implements OnInit {
  rows: AssetPendingApproval[] = [];
  comments: Record<number, string> = {};
  email = '';
  loading = false;
  busy = false;
  viewingOther = false;
  readonly canQueryOthers: boolean;

  constructor(private http: HttpService, private alert: AlertService, auth: AuthService) {
    this.canQueryOthers = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.SuperAdmin, RolesEnum.ITSupport, RolesEnum.HR]);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const email = this.canQueryOthers ? this.email.trim() : '';
    this.loading = true;
    this.http
      .GET(AssetController.pendingApproval, [
        { key: 'approverEmail', value: email },
        { key: 'pageSize', value: 100 },
      ])
      .subscribe((res) => {
        this.loading = false;
        if (!res.isSuccess) {
          this.rows = [];
          this.alert.fromResponse(res);
          return;
        }
        this.viewingOther = !!email;
        this.rows = Array.isArray(res.data) ? res.data : [];
      });
  }

  async act(s: AssetPendingApproval, approve: boolean): Promise<void> {
    const comment = (this.comments[s.stepId] || '').trim();
    if (!approve && !comment) {
      this.alert.error('assets.approvals.commentRequired');
      return;
    }
    if (!(await this.alert.confirm(approve ? 'assets.approvals.confirmApprove' : 'assets.approvals.confirmReject', { asset: s.request?.assetId }, 'actions.confirm', !approve))) return;
    this.busy = true;
    const url = approve ? WorkflowApprovalController.approveStep : WorkflowApprovalController.rejectStep;
    this.http.POST(url, { stepInstanceId: s.stepId, comment }).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, approve ? 'assets.approvals.approved' : 'assets.approvals.rejected')) this.load();
    });
  }
}
