import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { CareersController, apiLink } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { RecProfileFormComponent, RecReasonDialogComponent } from '../recruitment/common/recruitment-common';
import { saveBlob } from '../recruitment/shared/rec-files.component';
import { Candidate, EmploymentTypes, Lookup, PortalApplication, PortalInterview, PortalJob, RecFile, fileSize, googleCalendarUrl } from '../recruitment/recruitment.models';
import { CareersService } from './careers.service';

/** Company code of the parent route (/careers/:company/...). */
function companyOf(route: ActivatedRoute): string {
  return (route.parent?.snapshot.paramMap.get('company') ?? '').toLowerCase();
}

// =====================================================================================
//  Jobs list
// =====================================================================================

@Component({
  selector: 'app-careers-jobs',
  template: `
    <section class="careers-hero">
      <h1>{{ 'careers.heroTitle' | translate: { company: careers.company?.name } }}</h1>
      <p>{{ 'careers.heroText' | translate }}</p>
      <div class="careers-search">
        <mat-form-field appearance="outline" class="careers-search-text">
          <mat-label>{{ 'careers.searchJobs' | translate }}</mat-label>
          <input matInput [(ngModel)]="search" (keyup.enter)="load(1)" />
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.common.department' | translate }}</mat-label>
          <mat-select [(value)]="department" (selectionChange)="load(1)">
            <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
            <mat-option *ngFor="let d of departments" [value]="d.value">{{ d.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" *ngIf="branches?.length">
          <mat-label>{{ 'careers.location' | translate }}</mat-label>
          <mat-select [(value)]="branch" (selectionChange)="load(1)">
            <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
            <mat-option *ngFor="let b of branches" [value]="+b.value">{{ b.name }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.common.employmentType' | translate }}</mat-label>
          <mat-select [(value)]="type" (selectionChange)="load(1)">
            <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
            <mat-option *ngFor="let t of types" [value]="t">{{ 'recruitment.enums.employmentType.' + t | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
    </section>

    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="careers-count" *ngIf="!loading">{{ 'careers.jobsFound' | translate: { n: total } }}</div>
    <div class="careers-jobs">
      <a class="careers-job-card" *ngFor="let j of jobs" [routerLink]="['/careers', code, 'jobs', j.referenceNumber]" [queryParams]="campaign ? { c: campaign } : {}">
        <div class="careers-job-top">
          <h3>{{ title(j) }}</h3>
          <span class="ess-badge bg-light-success text-success" *ngIf="j.alreadyApplied">{{ 'careers.applied' | translate }}</span>
        </div>
        <div class="careers-job-meta">
          <span *ngIf="j.departmentName"><mat-icon>apartment</mat-icon>{{ j.departmentName }}</span>
          <span *ngIf="j.branchName || j.workLocation"><mat-icon>place</mat-icon>{{ j.workLocation || j.branchName }}</span>
          <span><mat-icon>schedule</mat-icon>{{ 'recruitment.enums.employmentType.' + j.employmentType | translate }}</span>
          <span *ngIf="j.minExperienceYears"><mat-icon>workspace_premium</mat-icon>{{ 'careers.minYears' | translate: { n: j.minExperienceYears } }}</span>
        </div>
        <p class="careers-job-text">{{ desc(j) }}</p>
        <div class="careers-job-foot">
          <span>{{ 'careers.postedOn' | translate }} {{ j.publishDate | localizedDate: 'dd/MM/yyyy' }}</span>
          <span *ngIf="j.closeDate">{{ 'careers.closesOn' | translate }} {{ j.closeDate | localizedDate: 'dd/MM/yyyy' }}</span>
        </div>
      </a>
    </div>
    <div class="ess-empty" *ngIf="!loading && !jobs.length"><mat-icon>work_off</mat-icon><p>{{ 'careers.noJobs' | translate }}</p></div>
    <div class="careers-more" *ngIf="jobs.length < total">
      <button mat-stroked-button color="primary" (click)="load(page + 1, true)">{{ 'careers.loadMore' | translate }}</button>
    </div>`,
})
export class CareersJobsComponent implements OnInit {
  code = '';
  jobs: PortalJob[] = [];
  departments: Lookup[] = [];
  branches: Lookup[] = [];
  types = EmploymentTypes;
  search = '';
  department: string | null = null;
  branch: number | null = null;
  type: string | null = null;
  campaign: string | null = null;
  page = 1;
  total = 0;
  loading = false;

  constructor(public careers: CareersService, private route: ActivatedRoute, private translate: TranslateService) {}

  ngOnInit(): void {
    this.code = companyOf(this.route);
    this.campaign = this.route.snapshot.queryParamMap.get('c');
    this.careers.get(CareersController.filters(this.code)).subscribe((r) => {
      if (r.isSuccess) { this.departments = r.data.departments; this.branches = r.data.branches; }
    });
    this.load(1);
  }

  load(page: number, append = false): void {
    this.page = page;
    this.loading = true;
    this.careers.get(CareersController.jobs(this.code), {
      pageIndex: page, pageSize: 12, search: this.search, departmentCode: this.department, branchId: this.branch, employmentType: this.type,
    }).subscribe((r) => {
      this.loading = false;
      if (!r.isSuccess) return;
      this.jobs = append ? [...this.jobs, ...(r.data ?? [])] : r.data ?? [];
      this.total = r.dataPages?.total ?? this.jobs.length;
    });
  }

  title(j: PortalJob): string {
    return this.translate.currentLang === 'ar' && j.titleAr ? j.titleAr : j.title;
  }

  desc(j: PortalJob): string {
    return (this.translate.currentLang === 'ar' && j.descriptionAr ? j.descriptionAr : j.description) ?? '';
  }
}

// =====================================================================================
//  Job page + apply
// =====================================================================================

@Component({
  selector: 'app-careers-job',
  templateUrl: './careers-job.component.html',
})
export class CareersJobComponent implements OnInit, OnDestroy {
  code = '';
  ref = '';
  job?: PortalJob;
  profile?: Candidate;
  notFound = false;
  coverLetter = '';
  accept = false;
  applying = false;
  appliedNumber = '';
  errors: string[] = [];
  private sub?: Subscription;

  constructor(public careers: CareersService, private route: ActivatedRoute, private router: Router, private alert: AlertService, public translate: TranslateService) {}

  ngOnInit(): void {
    this.code = companyOf(this.route);
    this.sub = this.route.paramMap.subscribe((p) => {
      this.ref = p.get('ref') ?? '';
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get campaign(): string | null {
    return this.route.snapshot.queryParamMap.get('c');
  }

  get ar(): boolean {
    return this.translate.currentLang === 'ar';
  }

  get hasCv(): boolean {
    return !!this.profile?.files?.some((f) => f.category === 'Cv');
  }

  get profileComplete(): boolean {
    return !!this.profile?.fullName && !!this.profile?.mobile;
  }

  get needsConsent(): boolean {
    return !this.profile?.consentAt;
  }

  load(): void {
    this.careers.get(CareersController.job(this.code, this.ref)).subscribe((r) => {
      this.notFound = !r.isSuccess;
      this.job = r.isSuccess ? r.data : undefined;
    });
    if (this.careers.loggedIn) {
      this.careers.get(CareersController.profile).subscribe((r) => (this.profile = r.isSuccess ? r.data : undefined));
    }
  }

  loginToApply(): void {
    this.router.navigate(['/careers', this.code, 'login'], { queryParams: { returnUrl: this.router.url } });
  }

  apply(): void {
    this.errors = [];
    if (this.needsConsent && !this.accept) { this.errors = ['careers.acceptRequired']; return; }
    this.applying = true;
    this.careers.post(CareersController.apply, {
      jobReference: this.ref, coverLetter: this.coverLetter, acceptPrivacyPolicy: this.accept || !this.needsConsent, campaignCode: this.campaign,
    }).subscribe((r) => {
      this.applying = false;
      if (!r.isSuccess) {
        if (r.error === 'unauthorized') { this.loginToApply(); return; }
        this.errors = [r.message, ...(Array.isArray(r.error) ? r.error : [])];
        return;
      }
      this.appliedNumber = r.data.applicationNumber;
      if (this.job) this.job.alreadyApplied = true;
    });
  }
}

// =====================================================================================
//  Login with a one-time code (no password)
// =====================================================================================

@Component({
  selector: 'app-careers-login',
  template: `
    <div class="careers-narrow">
      <mat-card class="cardWithShadow theme-card">
        <mat-card-content>
          <h2 class="m-t-0">{{ 'careers.loginTitle' | translate }}</h2>
          <p class="text-muted">{{ (step === 1 ? 'careers.loginHint' : 'careers.codeHint') | translate: { email: email } }}</p>
          <div class="ess-note error" *ngIf="error"><mat-icon>error</mat-icon>{{ error | translate }}</div>

          <form *ngIf="step === 1" (ngSubmit)="requestCode()">
            <mat-form-field appearance="outline" class="w-100">
              <mat-label>{{ 'recruitment.profile.email' | translate }}</mat-label>
              <input matInput type="email" name="email" [(ngModel)]="email" required autocomplete="email" dir="ltr" />
            </mat-form-field>
            <button mat-flat-button color="primary" class="w-100" [disabled]="busy || !email">{{ 'careers.sendCode' | translate }}</button>
          </form>

          <form *ngIf="step === 2" (ngSubmit)="verify()">
            <mat-form-field appearance="outline" class="w-100">
              <mat-label>{{ 'careers.code' | translate }}</mat-label>
              <input matInput name="code" [(ngModel)]="code" required inputmode="numeric" maxlength="6" autocomplete="one-time-code" dir="ltr" class="careers-code" />
            </mat-form-field>
            <button mat-flat-button color="primary" class="w-100" [disabled]="busy || code.length !== 6">{{ 'careers.verify' | translate }}</button>
            <div class="careers-login-links">
              <button mat-button type="button" (click)="step = 1; code = ''">{{ 'careers.changeEmail' | translate }}</button>
              <button mat-button type="button" [disabled]="busy" (click)="requestCode()">{{ 'careers.resend' | translate }}</button>
            </div>
          </form>
          <p class="ess-sub m-t-16">{{ 'careers.noPassword' | translate }}</p>
        </mat-card-content>
      </mat-card>
    </div>`,
})
export class CareersLoginComponent implements OnInit {
  company = '';
  step = 1;
  email = '';
  code = '';
  busy = false;
  error = '';

  constructor(private careers: CareersService, private route: ActivatedRoute, private router: Router, private translate: TranslateService, private alert: AlertService) {}

  ngOnInit(): void {
    this.company = companyOf(this.route);
    if (this.careers.loggedIn) this.done();
  }

  requestCode(): void {
    this.error = '';
    this.busy = true;
    this.careers.post(CareersController.requestCode(this.company), { email: this.email, lang: this.translate.currentLang }).subscribe((r) => {
      this.busy = false;
      if (!r.isSuccess) { this.error = r.message; return; }
      this.step = 2;
      this.alert.success('careers.codeSent');
    });
  }

  verify(): void {
    this.error = '';
    this.busy = true;
    this.careers.post(CareersController.verifyCode(this.company), { email: this.email, code: this.code.trim() }).subscribe((r) => {
      this.busy = false;
      if (!r.isSuccess) { this.error = r.message; return; }
      this.careers.saveSession({ ...r.data, tenantId: this.careers.company!.id });
      this.done(!r.data.profileCompleted);
    });
  }

  private done(profileFirst = false): void {
    const ret = this.route.snapshot.queryParamMap.get('returnUrl');
    if (profileFirst) this.router.navigate(['/careers', this.company, 'profile'], { queryParams: ret ? { returnUrl: ret } : {} });
    else this.router.navigateByUrl(ret && ret.startsWith('/careers/') ? ret : `/careers/${this.company}`);
  }
}

// =====================================================================================
//  Candidate profile + documents
// =====================================================================================

@Component({
  selector: 'app-careers-profile',
  template: `
    <div class="careers-page">
      <div class="ess-page-header">
        <div><h2 class="ess-page-title">{{ 'careers.myProfile' | translate }}</h2><div class="ess-page-subtitle">{{ 'careers.profileHint' | translate }}</div></div>
        <div class="ess-page-actions"><button mat-flat-button color="primary" [disabled]="saving" (click)="save()"><mat-icon>save</mat-icon>{{ 'actions.save' | translate }}</button></div>
      </div>
      <div class="ess-note warning" *ngIf="returnUrl"><mat-icon>info</mat-icon>{{ 'careers.completeToApply' | translate }}</div>
      <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>

      <mat-card class="cardWithShadow theme-card ess-card">
        <mat-card-content>
          <div class="ess-card-title"><mat-icon>description</mat-icon>{{ 'careers.documents' | translate }}</div>
          <div class="ess-note" [ngClass]="hasCv ? 'success' : 'warning'"><mat-icon>{{ hasCv ? 'check_circle' : 'upload_file' }}</mat-icon>{{ (hasCv ? 'careers.cvOk' : 'careers.cvMissing') | translate }}</div>
          <div class="rec-file" *ngFor="let f of files">
            <mat-icon class="rec-file-icon">{{ f.contentType.includes('pdf') ? 'picture_as_pdf' : 'description' }}</mat-icon>
            <div class="rec-file-body"><a class="f-w-600 cursor-pointer text-primary" (click)="download(f)">{{ f.fileName }}</a>
              <span class="ess-sub">{{ 'recruitment.enums.fileCategory.' + f.category | translate }} · {{ size(f.sizeBytes) }}</span></div>
            <button mat-icon-button color="warn" (click)="remove(f)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
          </div>
          <div class="rec-upload">
            <mat-form-field appearance="outline" class="rec-upload-cat">
              <mat-label>{{ 'recruitment.files.category' | translate }}</mat-label>
              <mat-select [(value)]="category">
                <mat-option *ngFor="let c of categories" [value]="c">{{ 'recruitment.enums.fileCategory.' + c | translate }}</mat-option>
              </mat-select>
            </mat-form-field>
            <input #picker type="file" hidden accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" (change)="upload(picker)" />
            <button mat-stroked-button color="primary" type="button" [disabled]="uploading" (click)="picker.click()"><mat-icon>upload_file</mat-icon>{{ 'recruitment.files.upload' | translate }}</button>
            <span class="ess-sub">{{ 'careers.fileHint' | translate }}</span>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card class="cardWithShadow theme-card ess-card">
        <mat-card-content>
          <app-rec-profile-form [profile]="profile" [emailReadonly]="true" [mobileRequired]="true"></app-rec-profile-form>
        </mat-card-content>
      </mat-card>
      <div class="ess-form-actions"><button mat-flat-button color="primary" [disabled]="saving" (click)="save()"><mat-icon>save</mat-icon>{{ 'actions.save' | translate }}</button></div>
    </div>`,
})
export class CareersProfileComponent implements OnInit {
  @ViewChild(RecProfileFormComponent) form!: RecProfileFormComponent;
  company = '';
  profile: Candidate | null = null;
  files: RecFile[] = [];
  categories = ['Cv', 'Certificate', 'ExperienceLetter', 'IdDocument', 'Other'];
  category = 'Cv';
  saving = false;
  uploading = false;
  errors: string[] = [];
  returnUrl: string | null = null;
  size = fileSize;

  constructor(private careers: CareersService, private route: ActivatedRoute, private router: Router, private alert: AlertService) {}

  get hasCv(): boolean {
    return this.files.some((f) => f.category === 'Cv');
  }

  ngOnInit(): void {
    this.company = companyOf(this.route);
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (!this.careers.loggedIn) { this.router.navigate(['/careers', this.company, 'login'], { queryParams: { returnUrl: this.router.url } }); return; }
    this.load();
  }

  load(): void {
    this.careers.get(CareersController.profile).subscribe((r) => {
      if (!r.isSuccess) { this.alert.fromResponse(r); return; }
      this.profile = r.data;
      this.files = r.data.files ?? [];
    });
  }

  /** Only the documents: what the candidate is typing in the form is kept. */
  loadFiles(): void {
    this.careers.get(CareersController.profile).subscribe((r) => {
      if (r.isSuccess) this.files = r.data.files ?? [];
    });
  }

  save(): void {
    this.errors = [];
    const v = this.form.value();
    if (!v) { this.errors = ['recruitment.common.fixErrors']; return; }
    this.saving = true;
    this.careers.post(CareersController.profile, v).subscribe((r) => {
      this.saving = false;
      if (!r.isSuccess) { this.errors = [r.message, ...(Array.isArray(r.error) ? r.error : [])]; return; }
      this.careers.updateSession({ fullName: v.fullName, profileCompleted: true });
      this.alert.success('careers.profileSaved');
      if (this.returnUrl && this.hasCv && this.returnUrl.startsWith('/careers/')) this.router.navigateByUrl(this.returnUrl);
    });
  }

  upload(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { this.alert.error('recruitment.files.tooLarge'); return; }
    const fd = new FormData();
    fd.append('category', this.category);
    fd.append('file', file, file.name);
    this.uploading = true;
    this.careers.post(CareersController.uploadFile, fd, true).subscribe((r) => {
      this.uploading = false;
      if (this.alert.fromResponse(r, 'recruitment.files.uploaded')) this.loadFiles();
    });
  }

  download(f: RecFile): void {
    this.careers.file(CareersController.downloadFile(f.id)).subscribe({ next: (b) => saveBlob(b, f.fileName), error: () => this.alert.error('recruitment.files.notAvailable') });
  }

  async remove(f: RecFile): Promise<void> {
    if (!(await this.alert.confirm('recruitment.files.confirmDelete', { name: f.fileName }, 'actions.delete', true))) return;
    this.careers.post(CareersController.deleteFile(f.id)).subscribe((r) => {
      if (this.alert.fromResponse(r, 'shared.deletedSuccessfully')) this.loadFiles();
    });
  }
}

// =====================================================================================
//  My applications
// =====================================================================================

@Component({
  selector: 'app-careers-applications',
  template: `
    <div class="careers-page">
      <div class="ess-page-header"><div><h2 class="ess-page-title">{{ 'careers.myApplications' | translate }}</h2></div></div>
      <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
      <div class="careers-app" *ngFor="let a of apps">
        <div class="careers-app-main">
          <a class="f-w-600 text-primary" [routerLink]="['/careers', company, 'jobs', a.jobReference]">{{ (ar && a.jobTitleAr) || a.jobTitle }}</a>
          <span class="ess-sub">{{ a.applicationNumber }} · {{ 'careers.appliedOn' | translate }} {{ a.appliedAt | localizedDate: 'dd/MM/yyyy' }}</span>
        </div>
        <div class="careers-app-status">
          <span class="careers-status" [attr.data-status]="a.publicStatus">{{ 'careers.status.' + a.publicStatus | translate }}</span>
          <span class="ess-sub">{{ a.statusDate | localizedDate: 'dd/MM/yyyy' }}</span>
        </div>
        <div class="careers-app-actions">
          <a mat-flat-button color="primary" *ngIf="a.offerId" [routerLink]="['/careers', company, 'offers', a.offerId]">
            <mat-icon>description</mat-icon>{{ (a.offerStatus === 'Accepted' || a.offerStatus === 'Rejected' ? 'careers.offer.view' : 'careers.offer.open') | translate }}</a>
          <a mat-stroked-button color="primary" *ngIf="a.offerStatus === 'Accepted'" [routerLink]="['/careers', company, 'documents']">
            <mat-icon>folder_shared</mat-icon>{{ 'careers.docs.open' | translate }}</a>
          <button mat-stroked-button color="warn" *ngIf="a.canWithdraw" (click)="withdraw(a)">{{ 'careers.withdraw' | translate }}</button>
        </div>
        <div class="careers-interviews" *ngIf="a.interviews?.length">
          <div class="careers-interview" *ngFor="let i of a.interviews" [class.past]="i.status !== 'Scheduled'">
            <mat-icon>{{ i.mode === 'Online' ? 'videocam' : i.mode === 'Phone' ? 'call' : 'apartment' }}</mat-icon>
            <div class="careers-interview-body">
              <div class="f-w-600">{{ 'careers.interview.title' | translate: { type: ('recruitment.enums.interviewType.' + i.type | translate) } }}
                <span class="ess-chip" *ngIf="i.status !== 'Scheduled'">{{ 'careers.interview.status.' + i.status | translate }}</span></div>
              <div class="ess-sub">{{ i.scheduledAt | localizedDate: 'EEEE dd/MM/yyyy HH:mm' }} · {{ i.durationMinutes }} {{ 'recruitment.interviews.minutes' | translate }}
                · {{ 'recruitment.enums.interviewMode.' + i.mode | translate }}</div>
              <div class="ess-sub" *ngIf="i.location">{{ i.location }}</div>
              <div class="ess-sub rec-pre" *ngIf="i.notes">{{ i.notes }}</div>
              <div class="careers-interview-actions" *ngIf="i.status === 'Scheduled'">
                <a mat-stroked-button color="primary" *ngIf="i.meetingUrl" [href]="i.meetingUrl" target="_blank" rel="noopener"><mat-icon>videocam</mat-icon>{{ 'recruitment.interviews.join' | translate }}</a>
                <a mat-stroked-button *ngIf="link(i.icsUrl)" [href]="link(i.icsUrl)"><mat-icon>event</mat-icon>{{ 'recruitment.interviews.addToCalendar' | translate }}</a>
                <a mat-stroked-button [href]="google(i)" target="_blank" rel="noopener"><mat-icon>calendar_month</mat-icon>{{ 'recruitment.interviews.googleCalendar' | translate }}</a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="ess-empty" *ngIf="!loading && !apps.length">
        <mat-icon>inbox</mat-icon><p>{{ 'careers.noApplications' | translate }}</p>
        <a mat-flat-button color="primary" [routerLink]="['/careers', company]">{{ 'careers.browseJobs' | translate }}</a>
      </div>
    </div>`,
})
export class CareersApplicationsComponent implements OnInit {
  company = '';
  apps: PortalApplication[] = [];
  loading = false;

  constructor(private careers: CareersService, private route: ActivatedRoute, private router: Router, private alert: AlertService, private dialog: MatDialog, private translate: TranslateService) {}

  get ar(): boolean {
    return this.translate.currentLang === 'ar';
  }

  ngOnInit(): void {
    this.company = companyOf(this.route);
    if (!this.careers.loggedIn) { this.router.navigate(['/careers', this.company, 'login'], { queryParams: { returnUrl: this.router.url } }); return; }
    this.load();
  }

  load(): void {
    this.loading = true;
    this.careers.get(CareersController.applications).subscribe((r) => {
      this.loading = false;
      if (this.alert.fromResponse(r)) this.apps = r.data ?? [];
    });
  }

  link = apiLink;

  google(i: PortalInterview): string {
    const title = `${this.translate.instant('careers.interview.calendarTitle')}: ${i.jobTitle} (${this.careers.company?.name ?? ''})`;
    return googleCalendarUrl(title, i.scheduledAt, i.durationMinutes, i.meetingUrl || i.location || '');
  }

  withdraw(a: PortalApplication): void {
    this.dialog.open(RecReasonDialogComponent, {
      width: '480px', maxWidth: '95vw',
      data: { titleKey: 'careers.withdrawTitle', messageKey: 'careers.withdrawHint', required: false, danger: true, confirmKey: 'careers.withdraw' },
    }).afterClosed().subscribe((r) => {
      if (!r) return;
      this.careers.post(CareersController.withdraw(a.id), { reason: r.reason }).subscribe((res) => {
        if (this.alert.fromResponse(res, 'careers.withdrawn')) this.load();
      });
    });
  }
}

// =====================================================================================
//  Privacy notice (shown before consent)
// =====================================================================================

@Component({
  selector: 'app-careers-privacy',
  template: `
    <div class="careers-narrow wide">
      <mat-card class="cardWithShadow theme-card"><mat-card-content>
        <h2 class="m-t-0">{{ 'careers.privacy' | translate }}</h2>
        <p *ngFor="let k of keys">{{ 'careers.privacyText.' + k | translate: { company: careers.company?.name } }}</p>
      </mat-card-content></mat-card>
    </div>`,
})
export class CareersPrivacyComponent {
  keys = ['p1', 'p2', 'p3', 'p4'];
  constructor(public careers: CareersService) {}
}
