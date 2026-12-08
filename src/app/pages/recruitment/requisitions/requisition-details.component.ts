import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent } from '../common/recruitment-common';
import { Requisition } from '../recruitment.models';

/** Requisition details: data, plan check, approval steps, history, files, openings and actions. */
@Component({
  selector: 'app-rec-requisition-details',
  templateUrl: './requisition-details.component.html',
})
export class RequisitionDetailsComponent extends BaseService implements OnInit {
  id = 0;
  r?: Requisition;
  loading = false;

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog) {
    super(injector);
  }

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe((p) => {
      this.id = +(p.get('id') ?? 0);
      this.load();
    });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getRequisition(this.id)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.r = res.data;
      else this.router.navigate(['/recruitment/requisitions']);
    });
  }

  async submit(): Promise<void> {
    if (!(await this.alert.confirm('recruitment.requisitions.confirmSubmit'))) return;
    this.http.POST(RecruitmentController.submitRequisition(this.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.requisitions.submitted')) this.load();
    });
  }

  cancel(): void {
    this.reason('recruitment.requisitions.cancel', 'recruitment.requisitions.cancelHint', (reason) =>
      this.http.POST(RecruitmentController.cancelRequisition(this.id), { reason }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.requisitions.cancelled')) this.load();
      }));
  }

  close(): void {
    this.reason('recruitment.requisitions.close', 'recruitment.requisitions.closeHint', (reason) =>
      this.http.POST(RecruitmentController.closeRequisition(this.id), { reason }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.requisitions.closed')) this.load();
      }));
  }

  async remove(): Promise<void> {
    if (!(await this.alert.confirm('recruitment.requisitions.confirmDelete', undefined, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deleteRequisition(this.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.router.navigate(['/recruitment/requisitions']);
    });
  }

  private reason(titleKey: string, messageKey: string, then: (reason: string) => void): void {
    this.dialog.open(RecReasonDialogComponent, { width: '480px', maxWidth: '95vw', data: { titleKey, messageKey, danger: true } })
      .afterClosed().subscribe((x) => x && then(x.reason));
  }

  get canDelete(): boolean {
    return !!this.r?.canEdit && this.r.status === 'Draft' && !this.r.submittedAt;
  }
}
