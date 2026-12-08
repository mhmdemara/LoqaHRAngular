import { BRAND_UI } from 'src/base/config/brand';
import { Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-branding',
  standalone: true,
  imports: [RouterModule],
  template: `
    <div class="branding" [class.branding-mini]="mini">
      <a routerLink="/dashboard" class="branding-link" [attr.aria-label]="brand.name">
        @if (mini) {
          <img [src]="brand.logoMark" [alt]="brand.name" />
        } @else {
          <img [src]="brand.logoBilingual" [alt]="brand.fullName" />
        }
      </a>
    </div>
  `,
  styles: [
    `
      :host { display: block; flex: 1; min-width: 0; }
      .branding { padding: 18px 8px 10px; }
      .branding-link { display: block; direction: ltr; }
      .branding img { height: 56px; width: auto; max-width: 100%; display: block; }
      /* mini menu: the logo mark only */
      .branding-mini { padding: 16px 0 12px; display: flex; justify-content: center; }
      .branding-mini img { height: 34px; }
    `,
  ],
})
export class BrandingComponent {
  readonly brand = BRAND_UI;

  @Input() mini = false;
}
