import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { HttpService } from 'src/base/services/http.service';
import { AlertService } from 'src/base/services/alert.service';
import { AuthController } from 'src/base/APIs/AuthController';
import { AuthShellComponent } from './auth-shell.component';
import { ForgotPasswordState, maskPhone, normalizeDigits } from './forgot-password.state';

const RESEND_SECONDS = 60;

/** step 2: OTP for the phone from step 1 -> POST auth/verifyOtp */
@Component({
  selector: 'app-verify-otp',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, TranslateModule, MaterialModule, AuthShellComponent],
  templateUrl: './verify-otp.component.html',
})
export class VerifyOtpComponent implements OnInit, OnDestroy {
  verifying = false;
  resending = false;
  secondsLeft = 0;
  phone = '';
  masked = '';
  private timer?: ReturnType<typeof setInterval>;

  form = new FormGroup({
    otp: new FormControl('', [Validators.required, Validators.pattern(/^[0-9٠-٩۰-۹]{4,5}$/)]),
  });

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private router: Router,
    private state: ForgotPasswordState
  ) {}

  ngOnInit(): void {
    // opened directly (no phone from step 1): start over
    if (!this.state.phoneNumber) {
      this.router.navigate(['/authentication/forgot-password'], { replaceUrl: true });
      return;
    }
    this.phone = this.state.phoneNumber;
    this.masked = maskPhone(this.phone);
    this.startCountdown();
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  /** keep digits only while typing (also converts Arabic digits) */
  onOtpInput() {
    const c = this.form.controls.otp;
    const clean = normalizeDigits(c.value || '').replace(/\D/g, '').slice(0, 5);
    if (clean !== c.value) c.setValue(clean);
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const otp = normalizeDigits(this.form.value.otp!);
    this.verifying = true;
    this.http.POST(AuthController.verifyOtp, { phoneNumber: this.phone, otp }).subscribe((res) => {
      this.verifying = false;
      if (res?.isSuccess === false) {
        this.alert.fromResponse(res);
        return;
      }
      this.state.setOtp(otp);
      this.router.navigate(['/authentication/new-password']);
    });
  }

  resend() {
    if (this.secondsLeft > 0 || this.resending) return;
    this.resending = true;
    this.http.POST(AuthController.forgotPassword, { phoneNumber: this.phone }).subscribe((res) => {
      this.resending = false;
      if (res?.isSuccess === false) {
        this.alert.fromResponse(res);
        return;
      }
      this.state.markResent();
      this.form.reset();
      this.alert.success('forgot.step2.resent');
      this.startCountdown();
    });
  }

  private startCountdown() {
    clearInterval(this.timer);
    const elapsed = Math.floor((Date.now() - (this.state.sentAt ?? Date.now())) / 1000);
    this.secondsLeft = Math.max(RESEND_SECONDS - elapsed, 0);
    this.timer = setInterval(() => {
      this.secondsLeft = Math.max(this.secondsLeft - 1, 0);
      if (!this.secondsLeft) clearInterval(this.timer);
    }, 1000);
  }
}
