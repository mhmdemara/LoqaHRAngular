import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent, RecruitmentAccessService } from '../common/recruitment-common';
import { EmploymentTypes, Offer, OfferListItem, OfferStatuses, OfferTemplate, OfferTerms, RecLookups, apiDate, printLetter } from '../recruitment.models';

// =====================================================================================
//  Offers list
// =====================================================================================

@Component({
  selector: 'app-rec-offers-list',
  template: `
    <app-page-header subtitleKey="recruitment.offers.subtitle"></app-page-header>
    <mat-card class="cardWithShadow ess-filter-card">
      <mat-card-content>
        <div>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'actions.search' | translate }}</mat-label>
            <input matInput [(ngModel)]="search" (keyup.enter)="pageIndex = 1; load()" />
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'recruitment.common.status' | translate }}</mat-label>
            <mat-select [(value)]="status" (selectionChange)="pageIndex = 1; load()">
              <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ 'statuses.' + s | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>
      </mat-card-content>
    </mat-card>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="ess-table-wrap" *ngIf="rows.length; else empty">
          <table mat-table [dataSource]="rows" class="w-100 ess-table">
            <ng-container matColumnDef="number">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.reference' | translate }}</th>
              <td mat-cell *matCellDef="let o"><a class="text-primary f-w-600" [routerLink]="['/recruitment/offers', o.id]">{{ o.offerNumber }}</a>
                <span class="ess-sub">{{ 'recruitment.offers.version' | translate: { n: o.currentVersionNo } }}</span></td>
            </ng-container>
            <ng-container matColumnDef="candidate">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.candidate' | translate }}</th>
              <td mat-cell *matCellDef="let o">{{ o.candidateName }}<span class="ess-sub">{{ o.jobReference }} · {{ o.jobTitle }}</span></td>
            </ng-container>
            <ng-container matColumnDef="gross">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.offers.gross' | translate }}</th>
              <td mat-cell *matCellDef="let o" class="ess-num">{{ o.grossSalary | number: '1.0-0' }}</td>
            </ng-container>
            <ng-container matColumnDef="dates">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.offers.joiningDate' | translate }}</th>
              <td mat-cell *matCellDef="let o">{{ (o.joiningDate | localizedDate: 'dd/MM/yyyy') || '—' }}
                <span class="ess-sub" *ngIf="o.expiryDate">{{ 'recruitment.offers.expires' | translate }} {{ o.expiryDate | localizedDate: 'dd/MM/yyyy' }}</span></td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.status' | translate }}</th>
              <td mat-cell *matCellDef="let o"><app-status-badge [status]="o.status"></app-status-badge>
                <span class="ess-sub" *ngIf="o.sentAt">{{ 'recruitment.offers.sentAt' | translate }} {{ o.sentAt | localizedDate: 'dd/MM/yyyy' }}</span></td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator *ngIf="total > pageSize" [length]="total" [pageSize]="pageSize" [pageIndex]="pageIndex - 1" [pageSizeOptions]="[10, 25, 50]" (page)="page($event)"></mat-paginator>
        <ng-template #empty><div class="ess-empty"><mat-icon>description</mat-icon><p>{{ 'recruitment.offers.empty' | translate }}</p></div></ng-template>
      </mat-card-content>
    </mat-card>`,
})
export class OffersListComponent implements OnInit {
  rows: OfferListItem[] = [];
  statuses = OfferStatuses;
  columns = ['number', 'candidate', 'gross', 'dates', 'status'];
  status: string | null = null;
  search = '';
  pageIndex = 1;
  pageSize = 25;
  total = 0;
  loading = false;

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getOffers, [
      { key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }, { key: 'search', value: this.search }, { key: 'status', value: this.status },
    ]).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.rows = res.data ?? [];
      this.total = res.dataPages?.total ?? this.rows.length;
    });
  }

  page(e: PageEvent): void {
    this.pageIndex = e.pageIndex + 1;
    this.pageSize = e.pageSize;
    this.load();
  }
}

// =====================================================================================
//  Offer details: terms (current version), approval, letter, versions, candidate answer
// =====================================================================================

@Component({
  selector: 'app-rec-offer-details',
  template: `
    <a class="ess-back-link" routerLink="/recruitment/offers"><mat-icon>arrow_back</mat-icon>{{ 'recruitment.offers.back' | translate }}</a>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <ng-container *ngIf="o">
      <div class="ess-page-header">
        <div>
          <h2 class="ess-page-title">{{ o.offerNumber }} · {{ o.candidateName }} <app-status-badge [status]="o.status"></app-status-badge></h2>
          <div class="ess-page-subtitle">
            <a [routerLink]="['/recruitment/applications', o.applicationId]" [queryParams]="{ tab: 'profile' }">{{ o.jobReference }} · {{ o.jobTitle }}</a>
            · {{ 'recruitment.offers.version' | translate: { n: o.currentVersionNo } }}
            <ng-container *ngIf="o.sentAt"> · {{ 'recruitment.offers.sentAt' | translate }} {{ o.sentAt | localizedDate: 'dd/MM/yyyy HH:mm' }}</ng-container>
            <ng-container *ngIf="o.viewedAt"> · {{ 'recruitment.offers.viewedAt' | translate }} {{ o.viewedAt | localizedDate: 'dd/MM/yyyy HH:mm' }}</ng-container>
          </div>
        </div>
        <div class="ess-page-actions">
          <button mat-stroked-button *ngIf="o.canEdit" [disabled]="saving" (click)="save()"><mat-icon>save</mat-icon>{{ 'recruitment.common.saveDraft' | translate }}</button>
          <button mat-flat-button color="primary" *ngIf="o.canSubmit" [disabled]="saving" (click)="submit()"><mat-icon>send</mat-icon>{{ 'recruitment.offers.submit' | translate }}</button>
          <button mat-flat-button color="primary" *ngIf="o.canSend" (click)="send()"><mat-icon>forward_to_inbox</mat-icon>{{ 'recruitment.offers.send' | translate }}</button>
          <button mat-stroked-button *ngIf="o.canRevise" (click)="withReason('revise')"><mat-icon>difference</mat-icon>{{ 'recruitment.offers.revise' | translate }}</button>
          <button mat-icon-button color="warn" *ngIf="o.canWithdraw" (click)="withReason('withdraw')" [matTooltip]="'recruitment.offers.withdraw' | translate"><mat-icon>block</mat-icon></button>
        </div>
      </div>

      <div class="ess-note success" *ngIf="o.status === 'Accepted'"><mat-icon>verified</mat-icon>
        <div>{{ 'recruitment.offers.acceptedBy' | translate: { name: o.acceptedName, date: (o.respondedAt | localizedDate: 'dd/MM/yyyy HH:mm') } }}
          <span class="ess-sub" *ngIf="o.acceptedIp">IP {{ o.acceptedIp }}</span></div></div>
      <div class="ess-note error" *ngIf="o.status === 'Rejected' || o.status === 'Withdrawn' || o.status === 'Expired'"><mat-icon>info</mat-icon>
        {{ 'recruitment.offers.closedNote.' + o.status | translate }}<ng-container *ngIf="o.responseReason">: {{ o.responseReason }}</ng-container></div>
      <div class="ess-note warning" *ngIf="o.status === 'Negotiation'"><mat-icon>forum</mat-icon>
        <div>{{ 'recruitment.offers.negotiationNote' | translate: { salary: (o.current.candidateRequestedSalary | number: '1.0-0') || '—' } }}
          <div *ngIf="o.responseReason" class="rec-pre">{{ o.responseReason }}</div></div></div>
      <div class="ess-note" *ngIf="o.current.status === 'Rejected'"><mat-icon>undo</mat-icon>{{ 'recruitment.offers.versionRejected' | translate }}</div>

      <div class="rec-form-layout">
        <div class="rec-form-main">
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="rec-lines-head">
                <div class="ess-card-title"><mat-icon>request_quote</mat-icon>{{ 'recruitment.offers.terms' | translate }}</div>
                <span class="ess-badge bg-light-error text-error" *ngIf="aboveRange">{{ 'recruitment.selection.aboveRange' | translate }}</span>
              </div>
              <div class="ess-note m-b-12" *ngIf="!o.canEdit"><mat-icon>lock</mat-icon>{{ 'recruitment.offers.lockedNote' | translate }}</div>
              <fieldset class="rec-fieldset" [disabled]="!o.canEdit">
                <div class="ess-form-grid">
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.jobTitle' | translate }}</mat-label>
                    <input matInput [(ngModel)]="t.jobTitle" maxlength="150" required /></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.department' | translate }}</mat-label>
                    <mat-select [(ngModel)]="t.departmentCode" [disabled]="!o.canEdit" required>
                      <mat-option *ngFor="let d of lookups.departments" [value]="d.value">{{ d.name }}</mat-option></mat-select></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.branch' | translate }}</mat-label>
                    <mat-select [(ngModel)]="t.branchId" [disabled]="!o.canEdit">
                      <mat-option [value]="null">—</mat-option>
                      <mat-option *ngFor="let b of lookups.branches" [value]="+b.value">{{ b.name }}</mat-option></mat-select></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.grade' | translate }}</mat-label>
                    <input matInput [(ngModel)]="t.grade" maxlength="50" /></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.employmentType' | translate }}</mat-label>
                    <mat-select [(ngModel)]="t.employmentType" [disabled]="!o.canEdit">
                      <mat-option *ngFor="let e of employmentTypes" [value]="e">{{ 'recruitment.enums.employmentType.' + e | translate }}</mat-option></mat-select></mat-form-field>
                  <app-rec-user-picker [(ngModel)]="t.reportingManagerId" [initialName]="o.current.reportingManagerName" label="recruitment.offers.reportingManager"></app-rec-user-picker>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.workLocation' | translate }}</mat-label>
                    <input matInput [(ngModel)]="t.workLocation" maxlength="200" /></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.workingHours' | translate }}</mat-label>
                    <input matInput [(ngModel)]="t.workingHours" maxlength="100" /></mat-form-field>
                </div>
                <div class="f-w-600 m-t-8 m-b-8">{{ 'recruitment.offers.package' | translate }}</div>
                <div class="ess-form-grid four">
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.basic' | translate }}</mat-label>
                    <input matInput type="number" min="0" [(ngModel)]="t.basicSalary" required /></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.housing' | translate }}</mat-label>
                    <input matInput type="number" min="0" [(ngModel)]="t.housingAllowance" /></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.transportation' | translate }}</mat-label>
                    <input matInput type="number" min="0" [(ngModel)]="t.transportationAllowance" /></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.other' | translate }}</mat-label>
                    <input matInput type="number" min="0" [(ngModel)]="t.otherAllowances" /></mat-form-field>
                </div>
                <div class="rec-gross">{{ 'recruitment.offers.gross' | translate }}: <b>{{ gross | number: '1.0-2' }}</b></div>
                <div class="ess-form-grid">
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.joiningDate' | translate }}</mat-label>
                    <input matInput [matDatepicker]="jd" [(ngModel)]="joining" [min]="today" />
                    <mat-datepicker-toggle matSuffix [for]="jd"></mat-datepicker-toggle><mat-datepicker #jd></mat-datepicker></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.expiryDate' | translate }}</mat-label>
                    <input matInput [matDatepicker]="ed" [(ngModel)]="expiry" [min]="today" [max]="joining" />
                    <mat-datepicker-toggle matSuffix [for]="ed"></mat-datepicker-toggle><mat-datepicker #ed></mat-datepicker>
                    <mat-hint>{{ 'recruitment.offers.expiryHint' | translate }}</mat-hint></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.probation' | translate }}</mat-label>
                    <input matInput type="number" min="0" max="12" [(ngModel)]="t.probationMonths" /></mat-form-field>
                  <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.offers.contractDuration' | translate }}</mat-label>
                    <input matInput type="number" min="0" max="120" [(ngModel)]="t.contractDurationMonths" /></mat-form-field>
                  <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.offers.benefits' | translate }}</mat-label>
                    <textarea matInput rows="2" maxlength="2000" [(ngModel)]="t.benefits"></textarea></mat-form-field>
                  <mat-form-field appearance="outline" class="ess-span-all" *ngIf="o.currentVersionNo > 1"><mat-label>{{ 'recruitment.offers.changeReason' | translate }}</mat-label>
                    <input matInput [(ngModel)]="t.changeReason" maxlength="1000" /></mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'recruitment.offers.template' | translate }}</mat-label>
                    <mat-select [(ngModel)]="templateId" [disabled]="!o.canEdit">
                      <mat-option *ngFor="let x of templates" [value]="x.id">{{ x.name }}</mat-option></mat-select></mat-form-field>
                </div>
              </fieldset>
              <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
            </mat-card-content>
          </mat-card>

          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="rec-lines-head">
                <div class="ess-card-title"><mat-icon>article</mat-icon>{{ 'recruitment.offers.letter' | translate }}
                  <span class="ess-chip" *ngIf="snapshot">{{ 'recruitment.offers.frozen' | translate }}</span></div>
                <div class="ess-actions">
                  <mat-button-toggle-group [value]="lang" (change)="lang = $event.value; loadLetter()">
                    <mat-button-toggle value="en">English</mat-button-toggle>
                    <mat-button-toggle value="ar">العربية</mat-button-toggle>
                  </mat-button-toggle-group>
                  <button mat-stroked-button (click)="print()" [disabled]="!letter"><mat-icon>print</mat-icon>{{ 'recruitment.offers.printPdf' | translate }}</button>
                </div>
              </div>
              <div class="ess-note m-b-8" *ngIf="o.canEdit"><mat-icon>info</mat-icon>{{ 'recruitment.offers.previewNote' | translate }}</div>
              <div class="rec-letter-preview"><div class="rec-letter" [attr.dir]="lang === 'ar' ? 'rtl' : 'ltr'" [innerHTML]="letterSafe"></div></div>
            </mat-card-content>
          </mat-card>
        </div>

        <div class="rec-form-side">
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>account_tree</mat-icon>{{ 'recruitment.offers.approval' | translate }}</div>
              <app-rec-workflow-steps [steps]="o.current.workflowSteps"></app-rec-workflow-steps>
            </mat-card-content>
          </mat-card>
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>layers</mat-icon>{{ 'recruitment.offers.versions' | translate }}</div>
              <div class="rec-version" *ngFor="let v of o.versions" [class.current]="v.versionNo === o.currentVersionNo">
                <div class="rec-lines-head">
                  <span class="f-w-600">{{ 'recruitment.offers.version' | translate: { n: v.versionNo } }}</span>
                  <app-status-badge [status]="v.status"></app-status-badge>
                </div>
                <div class="ess-sub">{{ 'recruitment.offers.gross' | translate }} {{ v.grossSalary | number: '1.0-0' }} · {{ v.createdByName }} · {{ v.createdAt | localizedDate: 'dd/MM/yyyy' }}</div>
                <div class="ess-sub" *ngIf="v.changeReason">{{ v.changeReason }}</div>
                <div class="ess-sub text-warning" *ngIf="v.candidateRequestedSalary">{{ 'recruitment.offers.requested' | translate }} {{ v.candidateRequestedSalary | number: '1.0-0' }}</div>
                <button mat-button color="primary" class="rec-mini-btn" *ngIf="v.status === 'Approved' || v.status === 'Superseded'" (click)="loadLetter(v.versionNo)">{{ 'recruitment.offers.viewLetter' | translate }}</button>
              </div>
            </mat-card-content>
          </mat-card>
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>attach_file</mat-icon>{{ 'recruitment.files.title' | translate }}</div>
              <app-rec-files entity="Offer" [entityId]="o.id" [files]="o.files" [canUpload]="isTeam" [canDelete]="isTeam" [categories]="['SignedOffer', 'Other']" (changed)="load()"></app-rec-files>
            </mat-card-content>
          </mat-card>
          <mat-card class="cardWithShadow theme-card ess-card">
            <mat-card-content>
              <div class="ess-card-title"><mat-icon>history</mat-icon>{{ 'recruitment.common.history' | translate }}</div>
              <app-rec-timeline [items]="o.history"></app-rec-timeline>
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </ng-container>`,
})
export class OfferDetailsComponent extends BaseService implements OnInit {
  id = 0;
  o?: Offer;
  t: OfferTerms = {} as OfferTerms;
  joining: Date | null = null;
  expiry: Date | null = null;
  templateId: number | null = null;
  templates: OfferTemplate[] = [];
  lookups: RecLookups = { branches: [], departments: [], jobTitles: [], recruiters: [] };
  employmentTypes = EmploymentTypes;
  today = new Date();
  lang: 'en' | 'ar' = 'en';
  letter = '';
  letterSafe: SafeHtml = '';
  snapshot = false;
  letterVersion: number | null = null;
  isTeam = false;
  loading = false;
  saving = false;
  errors: string[] = [];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog,
    private rec: RecruitmentAccessService, private sanitizer: DomSanitizer, private translate: TranslateService) {
    super(injector);
  }

  get gross(): number {
    return [this.t.basicSalary, this.t.housingAllowance, this.t.transportationAllowance, this.t.otherAllowances].reduce((s: number, x) => s + (+x || 0), 0);
  }
  /** Server flag (recomputed on every save against the requisition / opening range). */
  get aboveRange(): boolean { return !!this.o?.current.isAboveRange; }

  ngOnInit(): void {
    this.lang = this.translate.currentLang === 'ar' ? 'ar' : 'en';
    this.rec.access().subscribe((a) => (this.isTeam = a.isTeam));
    this.rec.lookups().subscribe((l) => (this.lookups = l));
    this.http.GET(RecruitmentController.offerTemplates).subscribe((res) => (this.templates = res.isSuccess ? (res.data ?? []).filter((x: OfferTemplate) => x.isActive) : []));
    this.activatedRoute.paramMap.subscribe((p) => { this.id = +(p.get('id') ?? 0); this.load(); });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getOffer(this.id)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) { this.router.navigate(['/recruitment/offers']); return; }
      this.o = res.data as Offer;
      const c = this.o.current;
      this.t = {
        branchId: c.branchId ?? null, departmentCode: c.departmentCode, jobTitle: c.jobTitle, grade: c.grade, reportingManagerId: c.reportingManagerId ?? null,
        employmentType: c.employmentType, workLocation: c.workLocation, basicSalary: c.basicSalary, housingAllowance: c.housingAllowance,
        transportationAllowance: c.transportationAllowance, otherAllowances: c.otherAllowances, benefits: c.benefits, probationMonths: c.probationMonths,
        contractDurationMonths: c.contractDurationMonths, workingHours: c.workingHours, changeReason: c.changeReason,
      } as OfferTerms;
      this.joining = c.joiningDate ? new Date(c.joiningDate) : null;
      this.expiry = c.expiryDate ? new Date(c.expiryDate) : null;
      this.templateId = this.o.templateId ?? null;
      this.loadLetter();
    });
  }

  private body(): any {
    const n = (x: any) => (x === '' || x == null ? null : +x);
    return {
      offerId: this.id, templateId: this.templateId,
      terms: {
        ...this.t, basicSalary: +this.t.basicSalary || 0, housingAllowance: +this.t.housingAllowance || 0, transportationAllowance: +this.t.transportationAllowance || 0,
        otherAllowances: +this.t.otherAllowances || 0, probationMonths: n(this.t.probationMonths), contractDurationMonths: n(this.t.contractDurationMonths),
        joiningDate: apiDate(this.joining), expiryDate: apiDate(this.expiry),
      },
    };
  }

  save(then?: () => void): void {
    this.errors = [];
    this.saving = true;
    this.http.POST(RecruitmentController.saveOffer, this.body()).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) { this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])]; return; }
      if (then) then();
      else { this.alert.success('shared.savedSuccessfully'); this.load(); }
    });
  }

  submit(): void {
    const go = async () => {
      if (!(await this.alert.confirm('recruitment.offers.confirmSubmit'))) { this.load(); return; }
      this.http.POST(RecruitmentController.offerAction('submit', this.id)).subscribe((res) => {
        if (!res.isSuccess) { this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])]; this.load(); return; }
        this.alert.success('recruitment.offers.submitted');
        this.load();
      });
    };
    this.o?.canEdit ? this.save(go) : go();
  }

  async send(): Promise<void> {
    if (!(await this.alert.confirm('recruitment.offers.confirmSend', { email: this.o?.candidateEmail ?? '' }))) return;
    this.http.POST(RecruitmentController.offerAction('send', this.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.offers.sent')) this.load();
    });
  }

  withReason(action: 'revise' | 'withdraw'): void {
    this.dialog.open(RecReasonDialogComponent, {
      width: '480px', maxWidth: '95vw',
      data: { titleKey: 'recruitment.offers.' + action + 'Title', messageKey: 'recruitment.offers.' + action + 'Note', danger: action === 'withdraw' },
    }).afterClosed().subscribe((r) => {
      if (!r) return;
      this.http.POST(RecruitmentController.offerAction(action, this.id), { reason: r.reason }).subscribe((res) => {
        if (this.alert.fromResponse(res, action === 'revise' ? 'recruitment.offers.revised' : 'recruitment.offers.withdrawn')) this.load();
      });
    });
  }

  loadLetter(version?: number): void {
    if (version !== undefined) this.letterVersion = version;
    this.http.GET(RecruitmentController.offerLetter(this.id), [{ key: 'lang', value: this.lang }, { key: 'version', value: this.letterVersion }]).subscribe((res) => {
      if (!res.isSuccess) { this.letter = ''; this.letterSafe = ''; return; }
      this.letter = res.data.html ?? '';
      this.snapshot = !!res.data.isSnapshot;
      // the server already removed scripts / handlers (OfferLetter.Clean); Angular keeps inline styles of the template
      this.letterSafe = this.sanitizer.bypassSecurityTrustHtml(this.letter);
    });
  }

  print(): void {
    printLetter(this.letter, `${this.o?.offerNumber ?? ''} ${this.o?.candidateName ?? ''}`, this.lang === 'ar');
  }
}
