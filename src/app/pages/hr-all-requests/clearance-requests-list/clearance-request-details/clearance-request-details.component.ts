import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ClearanceController } from 'src/base/APIs/ClearanceController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

/**
 * Preview of a clearance (end-of-service) request: employee, clearance date, notes, the resignation it closes
 * (type, last working day, status) and its approval steps, with reassign for HR like the other requests.
 */
@Component({
  selector: 'app-clearance-request-details',
  templateUrl: './clearance-request-details.component.html',
  styleUrls: ['../../resignation-requests-list/resignation-request-details/resignation-request-details.component.scss'],
})
export class ClearanceRequestDetailsComponent extends BaseService implements OnInit {
  id: any = null;
  request: any = null;
  loading = false;

  constructor(public override injector: Injector, private httpService: HttpService, private alert: AlertService, public dialog: MatDialog) {
    super(injector);
  }

  ngOnInit(): void {
    this.id = this.activatedRoute.snapshot.paramMap.get('id');
    this.load();
  }

  load(): void {
    this.loading = true;
    this.httpService.GET(`${ClearanceController.getById}/${this.id}`).subscribe({
      next: (res) => {
        this.loading = false;
        if (res?.isSuccess) this.request = res.data;
        else this.alert.fromResponse(res);
      },
      error: () => (this.loading = false),
    });
  }

  back(): void {
    this.router.navigateByUrl('/hr/all-clearance');
  }
}
