import { Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

/** login-page layout (brand panel + form column) shared by the forgot-password steps */
@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [RouterModule, TranslateModule],
  template: `
    <div class="lq-auth">
      <aside class="lq-auth__brand">
        <a routerLink="/" class="lq-auth__logo" [attr.aria-label]="'login.backHome' | translate">
          <img src="./assets/images/logos/logo-bilingual-white.svg" alt="لُقى LoqaHR" />
        </a>
        <div class="lq-auth__pitch">
          <h2>{{ 'login.brandTitle' | translate }}</h2>
          <p>{{ 'login.brandText' | translate }}</p>
        </div>
      </aside>
      <main class="lq-auth__main">
        <div class="lq-auth__top">
          <a routerLink="/" class="lq-auth__mobile-logo"><img src="./assets/images/logos/logo-horizontal.svg" alt="LoqaHR" /></a>
          <a routerLink="/authentication/login" class="lq-auth__back">{{ 'forgot.backToLogin' | translate }}</a>
        </div>
        <div class="lq-auth__box">
          <!-- the three steps are a real sequence -->
          <div class="fp-steps" [attr.aria-label]="'forgot.stepOf' | translate: { n: step, total: 3 }">
            <span [class.on]="step >= 1"></span><span [class.on]="step >= 2"></span><span [class.on]="step >= 3"></span>
          </div>
          <small class="fp-step-label">{{ 'forgot.stepOf' | translate: { n: step, total: 3 } }}</small>
          <h1>{{ title }}</h1>
          <p class="lq-auth__sub">
            {{ subtitle }}
            <!-- numbers (e.g. the phone) stay left-to-right inside Arabic text -->
            @if (subtitleLtr) { <bdi dir="ltr" class="fp-ltr">{{ subtitleLtr }}</bdi> }
          </p>
          <ng-content></ng-content>
        </div>
      </main>
    </div>
  `,
  styles: [
    `
      .fp-steps { display: flex; gap: 6px; margin-bottom: 10px; }
      .fp-steps span { flex: 1; height: 4px; border-radius: 999px; background: #dce6e4; }
      .fp-steps span.on { background: #105b5a; }
      .fp-ltr { font-weight: 600; color: #0b2e2d; unicode-bidi: isolate; }
      .fp-step-label { display: block; color: #5e7372; font-size: 13px; margin-bottom: 14px; }
      /* projected content of the step pages */
      :host ::ng-deep .fp-otp { font-size: 22px; letter-spacing: 0.4em; text-align: center; font-variant-numeric: tabular-nums; }
      :host ::ng-deep .fp-err { color: #d6453d; font-size: 13px; margin: -8px 0 12px; }
      :host ::ng-deep .lq-auth__new a[aria-disabled='true'] { pointer-events: none; opacity: 0.6; }
    `,
  ],
})
export class AuthShellComponent {
  @Input() step = 1;
  @Input() title = '';
  @Input() subtitle = '';
  /** left-to-right value shown after the subtitle (phone number) */
  @Input() subtitleLtr = '';
}
