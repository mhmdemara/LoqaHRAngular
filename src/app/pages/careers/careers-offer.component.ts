import { Component, OnInit } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { CareersController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { PortalOffer, printLetter } from '../recruitment/recruitment.models';
import { CareersService } from './careers.service';

/**
 * The candidate reads the approved offer and answers it: accept (typed full name + declaration;
 * the API records time, IP and browser), reject (reason) or ask for a change (salary + reason).
 */
@Component({
  selector: 'app-careers-offer',
  template: `
    <div class="careers-page">
      <a class="ess-back-link" [routerLink]="['/careers', company, 'applications']"><mat-icon>arrow_back</mat-icon>{{ 'careers.myApplications' | translate }}</a>
      <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
      <ng-container *ngIf="o">
        <div class="ess-page-header">
          <div>
            <h2 class="ess-page-title">{{ 'careers.offer.title' | translate }} · {{ (ar && o.jobTitleAr) || o.jobTitle }}</h2>
            <div class="ess-page-subtitle">{{ o.offerNumber }}
              <ng-container *ngIf="o.sentAt"> · {{ o.sentAt | localizedDate: 'dd/MM/yyyy' }}</ng-container></div>
          </div>
          <div class="ess-page-actions">
            <span class="careers-status" [attr.data-status]="o.status">{{ 'careers.offer.status.' + o.status | translate }}</span>
          </div>
        </div>

        <div class="ess-note warning" *ngIf="o.canRespond && o.expiryDate"><mat-icon>timer</mat-icon>{{ 'careers.offer.expiresOn' | translate: { date: (o.expiryDate | localizedDate: 'dd/MM/yyyy') } }}</div>
        <div class="ess-note success" *ngIf="o.status === 'Accepted'"><mat-icon>celebration</mat-icon>{{ 'careers.offer.acceptedNote' | translate: { date: (o.respondedAt | localizedDate: 'dd/MM/yyyy HH:mm') } }}</div>
        <div class="ess-note" *ngIf="o.status === 'Negotiation'"><mat-icon>forum</mat-icon>{{ 'careers.offer.negotiationNote' | translate }}</div>
        <div class="ess-note error" *ngIf="o.status === 'Expired' || o.status === 'Withdrawn' || o.status === 'Rejected'"><mat-icon>info</mat-icon>{{ 'careers.offer.closed.' + o.status | translate }}</div>

        <div class="careers-offer-layout">
          <mat-card class="cardWithShadow theme-card careers-offer-letter">
            <mat-card-content>
              <div class="rec-lines-head">
                <mat-button-toggle-group [value]="lang" (change)="lang = $event.value; render()" *ngIf="o.letterHtmlAr && o.letterHtmlEn">
                  <mat-button-toggle value="en">English</mat-button-toggle>
                  <mat-button-toggle value="ar">العربية</mat-button-toggle>
                </mat-button-toggle-group>
                <button mat-stroked-button (click)="print()"><mat-icon>print</mat-icon>{{ 'careers.offer.print' | translate }}</button>
              </div>
              <div class="rec-letter-preview"><div class="rec-letter" [attr.dir]="lang === 'ar' ? 'rtl' : 'ltr'" [innerHTML]="html"></div></div>
            </mat-card-content>
          </mat-card>

          <div class="careers-offer-side">
            <mat-card class="cardWithShadow theme-card">
              <mat-card-content>
                <div class="ess-card-title">{{ 'careers.offer.package' | translate }}</div>
                <dl class="rec-kv">
                  <!-- salary by salary code (offers saved before salary codes: the fixed amounts) -->
                  <ng-container *ngIf="o.salaryLines?.length; else fixed">
                    <ng-container *ngFor="let l of o.salaryLines">
                      <dt [class.f-w-600]="l.isBasic">{{ l.name }}</dt><dd [class.f-w-600]="l.isBasic">{{ l.amount | number: '1.0-2' }}</dd>
                    </ng-container>
                  </ng-container>
                  <ng-template #fixed>
                    <dt>{{ 'recruitment.offers.basic' | translate }}</dt><dd>{{ o.basicSalary | number: '1.0-2' }}</dd>
                    <dt>{{ 'recruitment.offers.housing' | translate }}</dt><dd>{{ o.housingAllowance | number: '1.0-2' }}</dd>
                    <dt>{{ 'recruitment.offers.transportation' | translate }}</dt><dd>{{ o.transportationAllowance | number: '1.0-2' }}</dd>
                    <dt>{{ 'recruitment.offers.other' | translate }}</dt><dd>{{ o.otherAllowances | number: '1.0-2' }}</dd>
                  </ng-template>
                  <dt class="f-w-600">{{ 'recruitment.offers.gross' | translate }}</dt><dd class="f-w-600">{{ o.grossSalary | number: '1.0-2' }}</dd>
                  <ng-container *ngIf="o.joiningDate"><dt>{{ 'recruitment.offers.joiningDate' | translate }}</dt><dd>{{ o.joiningDate | localizedDate: 'dd/MM/yyyy' }}</dd></ng-container>
                </dl>
              </mat-card-content>
            </mat-card>

            <mat-card class="cardWithShadow theme-card" *ngIf="o.canRespond">
              <mat-card-content>
                <div class="ess-card-title">{{ 'careers.offer.yourAnswer' | translate }}</div>
                <mat-button-toggle-group [value]="action" (change)="action = $event.value" class="careers-answer-toggle">
                  <mat-button-toggle value="accept"><mat-icon>check</mat-icon>{{ 'careers.offer.accept' | translate }}</mat-button-toggle>
                  <mat-button-toggle value="negotiate"><mat-icon>forum</mat-icon>{{ 'careers.offer.negotiate' | translate }}</mat-button-toggle>
                  <mat-button-toggle value="reject"><mat-icon>close</mat-icon>{{ 'careers.offer.reject' | translate }}</mat-button-toggle>
                </mat-button-toggle-group>

                <ng-container *ngIf="action === 'accept'">
                  <p class="ess-sub m-t-12">{{ 'careers.offer.acceptHint' | translate }}</p>
                  <mat-form-field appearance="outline" class="w-100">
                    <mat-label>{{ 'careers.offer.fullName' | translate }}</mat-label>
                    <input matInput [(ngModel)]="fullName" maxlength="150" autocomplete="name" required />
                    <mat-hint *ngIf="o.candidateName">{{ 'careers.offer.nameHint' | translate: { name: o.candidateName } }}</mat-hint>
                  </mat-form-field>
                  <mat-checkbox color="primary" class="careers-declaration" [(ngModel)]="confirm">{{ 'careers.offer.declaration' | translate: { job: (ar && o.jobTitleAr) || o.jobTitle } }}</mat-checkbox>
                </ng-container>
                <ng-container *ngIf="action === 'negotiate'">
                  <mat-form-field appearance="outline" class="w-100 m-t-12">
                    <mat-label>{{ 'careers.offer.requestedSalary' | translate }}</mat-label>
                    <input matInput type="number" min="1" [(ngModel)]="requestedSalary" required />
                    <mat-hint>{{ 'careers.offer.requestedHint' | translate }}</mat-hint>
                  </mat-form-field>
                </ng-container>
                <mat-form-field appearance="outline" class="w-100 m-t-12" *ngIf="action && action !== 'accept'">
                  <mat-label>{{ (action === 'reject' ? 'careers.offer.rejectReason' : 'careers.offer.negotiateReason') | translate }}</mat-label>
                  <textarea matInput rows="3" maxlength="1000" [(ngModel)]="reason" required></textarea>
                </mat-form-field>
                <div class="ess-note error" *ngIf="error"><mat-icon>error</mat-icon>{{ error | translate }}</div>
                <button mat-flat-button [color]="action === 'reject' ? 'warn' : 'primary'" class="w-100 m-t-12" *ngIf="action" [disabled]="busy || !valid" (click)="respond()">
                  {{ 'careers.offer.send.' + action | translate }}</button>
              </mat-card-content>
            </mat-card>
          </div>
        </div>
      </ng-container>
    </div>`,
})
export class CareersOfferComponent implements OnInit {
  company = '';
  id = 0;
  o?: PortalOffer;
  html: SafeHtml = '';
  lang: 'en' | 'ar' = 'en';
  action: 'accept' | 'reject' | 'negotiate' | null = null;
  fullName = '';
  confirm = false;
  reason = '';
  requestedSalary: number | null = null;
  loading = false;
  busy = false;
  error = '';

  constructor(private careers: CareersService, private route: ActivatedRoute, private router: Router, private alert: AlertService,
    private translate: TranslateService, private sanitizer: DomSanitizer) {}

  get ar(): boolean { return this.translate.currentLang === 'ar'; }

  get valid(): boolean {
    if (this.action === 'accept') return this.fullName.trim().length > 2 && this.confirm;
    if (this.action === 'reject') return !!this.reason.trim();
    if (this.action === 'negotiate') return !!this.reason.trim() && (+(this.requestedSalary ?? 0)) > 0;
    return false;
  }

  ngOnInit(): void {
    this.company = (this.route.parent?.snapshot.paramMap.get('company') ?? '').toLowerCase();
    this.id = +(this.route.snapshot.paramMap.get('id') ?? 0);
    if (!this.careers.loggedIn) { this.router.navigate(['/careers', this.company, 'login'], { queryParams: { returnUrl: this.router.url } }); return; }
    this.lang = this.ar ? 'ar' : 'en';
    this.load();
  }

  load(): void {
    this.loading = true;
    this.careers.get(CareersController.offer(this.id)).subscribe((r) => {
      this.loading = false;
      if (!this.alert.fromResponse(r)) { this.router.navigate(['/careers', this.company, 'applications']); return; }
      this.o = r.data;
      if (this.lang === 'ar' && !this.o!.letterHtmlAr) this.lang = 'en';
      if (this.lang === 'en' && !this.o!.letterHtmlEn) this.lang = 'ar';
      this.render();
    });
  }

  private get letter(): string { return (this.lang === 'ar' ? this.o?.letterHtmlAr : this.o?.letterHtmlEn) ?? ''; }

  render(): void {
    // approved snapshot, cleaned on the server (OfferLetter.Clean) before it was stored
    this.html = this.sanitizer.bypassSecurityTrustHtml(this.letter);
  }

  print(): void {
    printLetter(this.letter, this.o?.offerNumber ?? '', this.lang === 'ar');
  }

  respond(): void {
    if (!this.valid || !this.action) return;
    this.error = '';
    this.busy = true;
    const body = {
      action: this.action, fullName: this.fullName.trim(), confirm: this.confirm, reason: this.reason.trim(),
      requestedSalary: this.action === 'negotiate' ? +(this.requestedSalary ?? 0) : null,
    };
    this.careers.post(CareersController.respondOffer(this.id), body).subscribe((r) => {
      this.busy = false;
      if (!r.isSuccess) { this.error = r.message; return; }
      this.alert.success('careers.offer.answered.' + this.action);
      this.action = null;
      this.load();
    });
  }
}
