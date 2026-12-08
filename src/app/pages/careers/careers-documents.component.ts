import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { CareersController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { saveBlob } from '../recruitment/shared/rec-files.component';
import { PortalOnboarding, PortalPreEmployment, PreEmploymentItem, RecFile } from '../recruitment/recruitment.models';
import { CareersService } from './careers.service';

/** Batch 3: documents before joining (after the offer is accepted) + joining confirmation of the new employee. */
@Component({
  selector: 'app-careers-documents',
  template: `
    <div class="careers-page">
      <a class="ess-back-link" [routerLink]="['/careers', company, 'applications']"><mat-icon>arrow_back</mat-icon>{{ 'careers.myApplications' | translate }}</a>
      <div class="ess-page-header"><div><h2 class="ess-page-title">{{ 'careers.docs.title' | translate }}</h2>
        <div class="ess-page-subtitle">{{ 'careers.docs.subtitle' | translate }}</div></div></div>
      <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

      <mat-card class="cardWithShadow theme-card careers-onboarding" *ngFor="let p of plans">
        <mat-card-content>
          <div class="rec-lines-head">
            <div><h3 class="m-0">{{ 'careers.docs.welcome' | translate: { job: p.jobTitle } }}</h3>
              <div class="ess-sub">{{ 'careers.docs.joiningOn' | translate: { date: ((p.actualJoiningDate || p.joiningDate) | localizedDate: 'EEEE dd/MM/yyyy') } }}</div></div>
            <button mat-flat-button color="primary" *ngIf="p.canConfirm" (click)="confirm(p)"><mat-icon>how_to_reg</mat-icon>{{ 'careers.docs.confirmJoining' | translate }}</button>
            <span class="careers-status" data-status="Accepted" *ngIf="p.employeeConfirmedAt">{{ 'careers.docs.confirmed' | translate }}</span>
          </div>
          <div class="ess-note" *ngIf="!p.canConfirm && !p.employeeConfirmedAt"><mat-icon>info</mat-icon>{{ 'careers.docs.confirmLater' | translate }}</div>
          <div class="careers-doc" *ngFor="let t of p.myTasks"><mat-icon>task_alt</mat-icon><span class="rec-grow">{{ ar && t.nameAr ? t.nameAr : t.name }}</span>
            <span class="ess-sub">{{ t.dueDate | localizedDate: 'dd/MM/yyyy' }}</span></div>
        </mat-card-content>
      </mat-card>

      <div class="ess-empty" *ngIf="!loading && !lists.length && !plans.length"><mat-icon>folder_open</mat-icon><p>{{ 'careers.docs.none' | translate }}</p></div>
      <mat-card class="cardWithShadow theme-card" *ngFor="let l of lists">
        <mat-card-content>
          <div class="rec-lines-head">
            <h3 class="m-0">{{ (ar && l.jobTitleAr) || l.jobTitle }}</h3>
            <span class="careers-status" [attr.data-status]="l.complete ? 'Accepted' : 'Sent'">{{ (l.complete ? 'careers.docs.complete' : 'careers.docs.progress') | translate: { done: l.done, total: l.total } }}</span>
          </div>
          <div class="ess-note"><mat-icon>lock</mat-icon>{{ 'careers.docs.privacy' | translate }}</div>
          <div class="careers-doc-item" *ngFor="let i of l.items" [attr.data-status]="i.status">
            <div class="rec-lines-head">
              <div class="rec-grow">
                <span class="f-w-600">{{ ar && i.nameAr ? i.nameAr : i.name }}</span>
                <span class="ess-chip" *ngIf="!i.isMandatory">{{ 'careers.docs.optional' | translate }}</span>
                <div class="ess-sub" *ngIf="i.instructions">{{ i.instructions }}</div>
                <div class="ess-sub text-error" *ngIf="i.status === 'Rejected' && i.rejectReason"><mat-icon class="rec-inline-icon">error</mat-icon>{{ i.rejectReason }}</div>
              </div>
              <span class="careers-doc-status" [attr.data-status]="i.status">{{ 'careers.docs.status.' + i.status | translate }}</span>
            </div>
            <div class="careers-doc-files">
              <a class="ess-chip cursor-pointer" *ngFor="let f of i.files" (click)="download(f)"><mat-icon>description</mat-icon>{{ f.fileName }}</a>
              <ng-container *ngIf="i.status !== 'Verified' && i.status !== 'Waived'">
                <input #picker type="file" hidden accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" (change)="upload(i, picker)" />
                <button mat-stroked-button color="primary" type="button" [disabled]="busy === i.id" (click)="picker.click()">
                  <mat-icon>upload_file</mat-icon>{{ (i.files.length ? 'careers.docs.uploadAgain' : 'careers.docs.upload') | translate }}</button>
              </ng-container>
            </div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>`,
})
export class CareersDocumentsComponent implements OnInit {
  company = '';
  lists: PortalPreEmployment[] = [];
  plans: PortalOnboarding[] = [];
  loading = false;
  busy = 0;

  constructor(private careers: CareersService, private route: ActivatedRoute, private router: Router, private alert: AlertService, private translate: TranslateService) {}

  get ar(): boolean { return this.translate.currentLang === 'ar'; }

  ngOnInit(): void {
    this.company = (this.route.parent?.snapshot.paramMap.get('company') ?? '').toLowerCase();
    if (!this.careers.loggedIn) { this.router.navigate(['/careers', this.company, 'login'], { queryParams: { returnUrl: this.router.url } }); return; }
    this.load();
  }

  load(): void {
    this.loading = true;
    this.careers.get(CareersController.preEmployment).subscribe((r) => {
      this.loading = false;
      if (this.alert.fromResponse(r)) this.lists = r.data ?? [];
    });
    this.careers.get(CareersController.onboarding).subscribe((r) => (this.plans = r.isSuccess ? r.data ?? [] : []));
  }

  upload(i: PreEmploymentItem, input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file, file.name);
    this.busy = i.id;
    this.careers.post(CareersController.preEmploymentUpload(i.id), fd, true).subscribe((r) => {
      this.busy = 0;
      if (this.alert.fromResponse(r, 'careers.docs.uploaded')) this.load();
    });
  }

  download(f: RecFile): void {
    this.careers.file(CareersController.downloadFile(f.id)).subscribe({ next: (b) => saveBlob(b, f.fileName), error: () => this.alert.error('recruitment.files.notAvailable') });
  }

  async confirm(p: PortalOnboarding): Promise<void> {
    if (!(await this.alert.confirm('careers.docs.confirmJoiningQ'))) return;
    this.careers.post(CareersController.onboardingConfirm(p.planId), {}).subscribe((r) => {
      if (this.alert.fromResponse(r, 'careers.docs.thanks')) this.load();
    });
  }
}
