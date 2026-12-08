import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { CareersService } from './careers.service';

/** Public layout of the careers portal: company header, language switch, candidate menu. */
@Component({
  selector: 'app-careers-layout',
  template: `
    <div class="careers-shell" [attr.dir]="dir">
      <header class="careers-header">
        <div class="careers-header-inner">
          <a class="careers-brand" [routerLink]="['/careers', code]">
            <img *ngIf="careers.company?.logoUrl" [src]="careers.company?.logoUrl" alt="" />
            <span class="careers-brand-name">{{ careers.company?.name || code }}</span>
            <span class="careers-brand-sub">{{ 'careers.title' | translate }}</span>
          </a>
          <nav class="careers-nav" *ngIf="found">
            <a mat-button [routerLink]="['/careers', code]" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">{{ 'careers.jobs' | translate }}</a>
            <ng-container *ngIf="careers.loggedIn; else anon">
              <a mat-button [routerLink]="['/careers', code, 'applications']" routerLinkActive="active">{{ 'careers.myApplications' | translate }}</a>
              <a mat-button [routerLink]="['/careers', code, 'profile']" routerLinkActive="active">{{ 'careers.myProfile' | translate }}</a>
              <button mat-button (click)="logout()"><mat-icon>logout</mat-icon><span class="careers-hide-sm">{{ 'careers.logout' | translate }}</span></button>
            </ng-container>
            <ng-template #anon>
              <a mat-flat-button color="primary" [routerLink]="['/careers', code, 'login']">{{ 'careers.login' | translate }}</a>
            </ng-template>
            <button mat-stroked-button class="careers-lang" (click)="toggleLang()" [attr.aria-label]="'careers.language' | translate">{{ lang === 'ar' ? 'English' : 'العربية' }}</button>
          </nav>
        </div>
      </header>
      <main class="careers-main">
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <router-outlet *ngIf="found"></router-outlet>
        <div class="ess-empty careers-notfound" *ngIf="!loading && !found">
          <mat-icon>domain_disabled</mat-icon>
          <p>{{ 'careers.companyNotFound' | translate }}</p>
        </div>
      </main>
      <footer class="careers-footer">
        <span>© {{ year }} {{ careers.company?.name }}</span>
        <a [routerLink]="['/careers', code, 'privacy']">{{ 'careers.privacy' | translate }}</a>
      </footer>
    </div>`,
})
export class CareersLayoutComponent implements OnInit, OnDestroy {
  code = '';
  found = false;
  loading = true;
  dir = 'ltr';
  lang = 'en';
  year = new Date().getFullYear();
  private subs: Subscription[] = [];

  constructor(
    public careers: CareersService,
    private route: ActivatedRoute,
    private router: Router,
    private direction: DirectionService,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.direction.CheckLanguage();
    this.subs.push(this.direction.dir$.subscribe((d) => (this.dir = d)));
    this.subs.push(this.direction.lang$.subscribe((l) => (this.lang = l)));
    // ?lang=ar in shared links
    const ql = this.route.snapshot.queryParamMap.get('lang');
    if (ql === 'ar' || ql === 'en') this.direction.ChooseLang(ql, ql === 'ar' ? 'rtl' : 'ltr');

    this.subs.push(this.route.paramMap.subscribe((p) => {
      this.code = (p.get('company') ?? '').toLowerCase();
      this.loading = true;
      this.careers.setCompany(this.code).subscribe((c) => {
        this.loading = false;
        this.found = !!c;
        this.translate.get('careers.title').subscribe((t) => (document.title = `${c?.name ?? this.code} · ${t}`));
      });
    }));
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
  }

  toggleLang(): void {
    const ar = this.lang !== 'ar';
    this.direction.ChooseLang(ar ? 'ar' : 'en', ar ? 'rtl' : 'ltr');
  }

  logout(): void {
    this.careers.logout();
    this.router.navigate(['/careers', this.code]);
  }
}
