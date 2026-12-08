import { DatePipe } from '@angular/common';
import { Component, Injector, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, FormControl, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { SettingsController } from 'src/base/APIs/SettingsController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-mobile-app-settings',
  templateUrl: './mobile-app-settings.component.html',
  styleUrls: ['./mobile-app-settings.component.scss']
})
export class MobileAppSettingsComponent extends BaseService implements OnInit {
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
      mAppVersion: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      mLocationUpdateIntervalType: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      mLocationUpdateInterval: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      mPrivacyPolicyLink: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      apiBaseUrl: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
    });
  }

  getBasicSettings() {
    // this.spinnerService.show();
    this.httpService.GET(SettingsController.getMobileAppSettings).subscribe({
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
      mAppVersion: data.mAppVersion,
      mLocationUpdateIntervalType: data.mLocationUpdateIntervalType,
      mLocationUpdateInterval: data.mLocationUpdateInterval,
      mPrivacyPolicyLink: data.mPrivacyPolicyLink,
      apiBaseUrl: data.apiBaseUrl,
    });
  }
}