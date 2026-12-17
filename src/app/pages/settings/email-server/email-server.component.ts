import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { CompanySettingsController } from 'src/base/APIs/CompanySettingsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';

interface EmailServer {
  companyName?: string;
  from?: string;
  smtpServer?: string;
  port: number;
  userName?: string;
  password?: string;
  hasPassword?: boolean;
  emailCC?: string;
  enableSsl: boolean;
}

/**
 * /settings/email — the company's e-mail server (SMTP) used for approvals, reports and alerts. The password is
 * write only (stored encrypted); "Send a test e-mail" sends to the signed-in user with the saved server.
 */
@Component({
  selector: 'app-email-server',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule],
  template: `
    <mat-card class="cardWithShadow">
      <mat-card-content>
        <h2 class="m-b-4">{{ 'emailServer.title' | translate }}</h2>
        <p class="muted">{{ 'emailServer.intro' | translate }}</p>

        <form #f="ngForm" (ngSubmit)="save()" *ngIf="model" class="es-form">
          <mat-form-field appearance="outline">
            <mat-label>{{ 'emailServer.smtpServer' | translate }}</mat-label>
            <input matInput name="smtpServer" [(ngModel)]="model.smtpServer" required dir="ltr" placeholder="smtp.office365.com" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'emailServer.port' | translate }}</mat-label>
            <input matInput type="number" name="port" [(ngModel)]="model.port" required min="1" max="65535" dir="ltr" />
            <mat-hint>{{ 'emailServer.portHint' | translate }}</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'emailServer.from' | translate }}</mat-label>
            <input matInput type="email" name="from" [(ngModel)]="model.from" required dir="ltr" placeholder="hr@company.com" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'emailServer.companyName' | translate }}</mat-label>
            <input matInput name="companyName" [(ngModel)]="model.companyName" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'emailServer.userName' | translate }}</mat-label>
            <input matInput name="userName" [(ngModel)]="model.userName" dir="ltr" autocomplete="off" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'emailServer.password' | translate }}</mat-label>
            <input matInput type="password" name="password" [(ngModel)]="model.password" dir="ltr" autocomplete="new-password"
              [placeholder]="model.hasPassword ? '••••••••' : ''" />
            <mat-hint>{{ (model.hasPassword ? 'emailServer.passwordKept' : 'emailServer.passwordNone') | translate }}</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline" class="wide">
            <mat-label>{{ 'emailServer.cc' | translate }}</mat-label>
            <input matInput name="emailCC" [(ngModel)]="model.emailCC" dir="ltr" />
            <mat-hint>{{ 'emailServer.ccHint' | translate }}</mat-hint>
          </mat-form-field>
          <mat-slide-toggle name="enableSsl" [(ngModel)]="model.enableSsl" class="wide">{{ 'emailServer.ssl' | translate }}</mat-slide-toggle>

          <div class="es-actions wide">
            <button mat-stroked-button type="button" (click)="test()" [disabled]="busy || dirty">{{ 'emailServer.test' | translate }}</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="busy || f.invalid">{{ 'actions.save' | translate }}</button>
          </div>
          <p class="muted wide" *ngIf="dirty">{{ 'emailServer.saveFirst' | translate }}</p>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: [
    `
      .muted { color: var(--brand-text-muted); }
      .es-form { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; margin-top: 16px; max-width: 900px; }
      .wide { grid-column: 1 / -1; }
      .es-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px; }
      @media (max-width: 700px) { .es-form { grid-template-columns: 1fr; } }
    `,
  ],
})
export class EmailServerComponent implements OnInit {
  model: EmailServer | null = null;
  busy = false;
  private saved = '';

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.http.GET(CompanySettingsController.emailServer).subscribe((res) => {
      this.model = res?.isSuccess ? { ...(res.data as EmailServer), password: '' } : { port: 587, enableSsl: true };
      this.saved = this.snapshot();
    });
  }

  /** test only what is saved */
  get dirty(): boolean {
    return !!this.model && this.snapshot() !== this.saved;
  }

  save(): void {
    if (!this.model) return;
    this.busy = true;
    this.http.POST(CompanySettingsController.emailServer, this.model).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'emailServer.saved')) {
        if (this.model!.password) this.model!.hasPassword = true;
        this.model!.password = '';
        this.saved = this.snapshot();
      }
    });
  }

  test(): void {
    this.busy = true;
    this.http.POST(CompanySettingsController.testEmail, {}).subscribe((res) => {
      this.busy = false;
      this.alert.fromResponse(res);
    });
  }

  private snapshot(): string {
    const { hasPassword, ...rest } = this.model ?? ({} as any);
    return JSON.stringify(rest);
  }
}
