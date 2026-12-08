import { REQUEST_STATUS_COLORS } from 'src/base/config/brand';
import { DatePipe } from '@angular/common';
import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { TransferWorkerController } from 'src/base/APIs/TransferWorkerController';
import { TravelController } from 'src/base/APIs/TravelController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-transfer-worker-request-details',
  templateUrl: './transfer-worker-request-details.component.html',
  styleUrls: ['./transfer-worker-request-details.component.scss']
})
export class TransferWorkerRequestDetailsComponent extends BaseService
  implements OnInit
{
  id: any = null;
  type: any = null;
  request: any = null;
  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private datePipe: DatePipe,
    public dialog: MatDialog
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
      this.getRequestDetails();
    }
  }

  getRequestDetails() {
    // this.spinnerService.show();
    this.httpService.GET(`${TransferWorkerController.getById}/${this.id}`).subscribe({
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

  getLastPendingStep() {
    var record = this.request?.steps
      .reverse()
      .find((x: any) => x.status == 'PendingApproval');
    if (record) return record['id'];
  }

}
