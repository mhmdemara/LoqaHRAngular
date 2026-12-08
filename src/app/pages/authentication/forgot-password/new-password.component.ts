import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { HttpService } from 'src/base/services/http.service';
import { AlertService } from 'src/base/services/alert.service';
import { AuthController } from 'src/base/APIs/AuthController';
import { AuthShellComponent } from './auth-shell.component';
import { ForgotPasswordState } from './forgot-password.state';

function samePassword(g: AbstractControl): ValidationErrors | null {
  const p = g.get('password')?.value;
  const c = g.get('confirmPassword')?.value;
  return p && c && p !== c ? { mismatch: true } : null;
}

/** step 3: new password twice -> POST auth/resetPassword { phoneNumber, otpNumber, password } */
@Component({
  selector: 'app-new-password',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, TranslateModule, MaterialModule, AuthShellComponent],
  templateUrl: './new-password.component.html',
})
export class NewPasswordComponent implements OnInit {
  saving = false;
  hide = true;

  form = new FormGroup(
    {
      password: new FormControl('', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/),
      ]),
      confirmPassword: new FormControl('', Validators.required),
    },
    { validators: samePassword }
  );

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private router: Router,
    private state: ForgotPasswordState
  ) {}

  ngOnInit(): void {
    // needs the phone (step 1) and the verified code (step 2)
    if (!this.state.phoneNumber) {
      this.router.navigate(['/authentication/forgot-password'], { replaceUrl: true });
    } else if (!this.state.otp) {
      this.router.navigate(['/authentication/verify-otp'], { replaceUrl: true });
    }
  }

  get mismatch() {
    return this.form.hasError('mismatch') && this.form.controls.confirmPassword.touched;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const body = {
      phoneNumber: this.state.phoneNumber,
      otpNumber: this.state.otp,
      password: this.form.value.password,
    };
    this.saving = true;
    this.http.POST(AuthController.resetPassword, body).subscribe((res) => {
      this.saving = false;
      if (res?.isSuccess === false) {
        this.alert.fromResponse(res);
        return;
      }
      this.state.clear();
      this.alert.success('forgot.step3.done');
      this.router.navigate(['/authentication/login'], { replaceUrl: true });
    });
  }
}
