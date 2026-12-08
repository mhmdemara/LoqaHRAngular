import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { HttpService } from 'src/base/services/http.service';
import { AlertService } from 'src/base/services/alert.service';
import { AuthController } from 'src/base/APIs/AuthController';
import { AuthShellComponent } from './auth-shell.component';
import { ForgotPasswordState, normalizeDigits } from './forgot-password.state';

/** step 1: phone number -> POST auth/forgotPassword (sends the OTP) */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, TranslateModule, MaterialModule, AuthShellComponent],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  sending = false;
  form = new FormGroup({
    phoneNumber: new FormControl(this.state.phoneNumber ?? '', [
      Validators.required,
      //Validators.pattern(/^\+?[0-9٠-٩۰-۹\s-]{8,16}$/),
    ]),
  });

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private router: Router,
    private state: ForgotPasswordState
  ) {}

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const phoneNumber = normalizeDigits(this.form.value.phoneNumber!);
    this.sending = true;
    this.http.POST(AuthController.forgotPassword, { phoneNumber }).subscribe((res) => {
      this.sending = false;
      if (res?.isSuccess === false) {
        this.alert.fromResponse(res);
        return;
      }
      this.state.setPhone(phoneNumber);
      this.router.navigate(['/authentication/verify-otp']);
    });
  }
}
