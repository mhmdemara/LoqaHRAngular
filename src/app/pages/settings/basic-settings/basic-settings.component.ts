import { DatePipe } from '@angular/common';
import { Component, Injector, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { SettingsController } from 'src/base/APIs/SettingsController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-basic-settings',
  templateUrl: './basic-settings.component.html',
  styleUrls: ['./basic-settings.component.scss'],
})
export class BasicSettingsComponent extends BaseService implements OnInit {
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
      appName: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      appVersion: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      country: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      currency: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      currencySymbol: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      phoneCountryCode: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
    });
  }

  getBasicSettings() {
    // this.spinnerService.show();
    this.httpService.GET(SettingsController.getBasicSettings).subscribe({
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
      appName: data.appName,
      appVersion: data.appVersion,
      country: data.country,
      currency: data.currency,
      currencySymbol: data.currencySymbol,
      phoneCountryCode: data.phoneCountryCode,
    });
  }
}
