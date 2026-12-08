import { BRAND_UI } from 'src/base/config/brand';
import { Component, Injector, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { AuthService } from 'src/app/services/business/auth.service';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { AuthController } from 'src/base/APIs/AuthController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss'],
})
export class ChangePasswordComponent extends BaseService implements OnInit {
  readonly brand = BRAND_UI;

  form: FormGroup = null;
  hideCurrentPassword: boolean = true;
  hideNewPassword: boolean = true;
  hideConfirmPassword: boolean = true;

  constructor(
    public override injector: Injector,
    private fb: FormBuilder,
    private httpService: HttpService,
    private directionService: DirectionService,
    private authService: AuthService
  ) {
    super(injector);
    this.directionService.CheckLanguage();
  }

  ngOnInit() {
    this.initForm();
  }

  initForm() {
    this.form = this.fb.group({
      currentPassword: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      newPassword: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      confirmPassword: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
    });
  }

  changePassword() {
    var data: any = {
      currentPassword: this.form.value.currentPassword,
      newPassword: this.form.value.newPassword,
      confirmPassword: this.form.value.confirmPassword,
    };
    this.httpService.POST(AuthController.changePassword, data).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.authService.Logout();
          this.router.navigate(['/authentication/login']);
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
}
