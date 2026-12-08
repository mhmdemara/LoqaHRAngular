import { BRAND_UI } from 'src/base/config/brand';
import { Component, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { AuthService } from 'src/app/services/business/auth.service';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { AuthController } from 'src/base/APIs/AuthController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'],
})
export class ResetPasswordComponent extends BaseService implements OnInit {
  readonly brand = BRAND_UI;

  form: FormGroup = null;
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
      email: new FormControl<string>(
        '',
        Validators.compose([Validators.required, Validators.email])
      ),
    });
  }

  resetPassword() {
    var data: any = {
      email: this.form.value.email,
    };
    this.httpService.POST(AuthController.resetPassword, data).subscribe({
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
