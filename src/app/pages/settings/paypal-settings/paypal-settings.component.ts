import { DatePipe } from '@angular/common';
import { Component, Injector, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, FormControl, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { SettingsController } from 'src/base/APIs/SettingsController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-paypal-settings',
  templateUrl: './paypal-settings.component.html',
  styleUrls: ['./paypal-settings.component.scss']
})
export class PaypalSettingsComponent extends BaseService implements OnInit {
  data: any;
  form: FormGroup = null;

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    this.getBasicSettings();
  }

  initForm() {
    this.form = this.fb.group({
      paypalMode: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      paypalClientId: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      paypalClientSecret: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
    });
  }

  getBasicSettings() {
    // this.spinnerService.show();
    this.httpService.GET(SettingsController.getPaypalSettings).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.data = res.data;
          this.setFormData(this.data);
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

  setFormData(data: any) {
    this.form.patchValue({
      paypalMode: data.paypalMode,
      paypalClientId: data.paypalClientId,
      paypalClientSecret: data.paypalClientSecret,
    });
  }
}