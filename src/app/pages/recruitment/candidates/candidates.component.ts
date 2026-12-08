import { Component, Inject, Injector, OnInit, ViewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecProfileFormComponent } from '../common/recruitment-common';
import { Candidate, CandidateListItem, CandidateSources, OpeningListItem } from '../recruitment.models';

// =====================================================================================
//  Talent pool list
// =====================================================================================

@Component({
  selector: 'app-rec-candidates-list',
  template: `
    <app-page-header subtitleKey="recruitment.candidates.subtitle">
      <a mat-flat-button color="primary" routerLink="/recruitment/candidates/new"><mat-icon>person_add</mat-icon> {{ 'recruitment.candidates.add' | translate }}</a>
    </app-page-header>
    <mat-card class="cardWithShadow ess-filter-card">
      <mat-card-content>
        <div>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'actions.search' | translate }}</mat-label>
            <input matInput [(ngModel)]="search" (keyup.enter)="pageIndex = 1; load()" [placeholder]="'recruitment.candidates.searchHint' | translate" />
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ 'recruitment.common.source' | translate }}</mat-label>
            <mat-select [(value)]="source" (selectionChange)="pageIndex = 1; load()">
              <mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of sources" [value]="s">{{ 'recruitment.enums.source.' + s | translate }}</mat-option>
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
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.name' | translate }}</th>
              <td mat-cell *matCellDef="let c"><a class="text-primary f-w-600" [routerLink]="['/recruitment/candidates', c.id]">{{ c.fullName || '—' }}</a><span class="ess-sub">{{ c.candidateNumber }}</span></td>
            </ng-container>
            <ng-container matColumnDef="contact">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.candidates.contact' | translate }}</th>
              <td mat-cell *matCellDef="let c"><span dir="ltr">{{ c.email }}</span><span class="ess-sub" dir="ltr">{{ c.mobile }}</span></td>
            </ng-container>
            <ng-container matColumnDef="job">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.profile.currentJobTitle' | translate }}</th>
              <td mat-cell *matCellDef="let c">{{ c.currentJobTitle || '—' }}<span class="ess-sub" *ngIf="c.totalExperienceYears != null">{{ 'recruitment.candidates.years' | translate: { n: c.totalExperienceYears } }}</span></td>
            </ng-container>
            <ng-container matColumnDef="source">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.source' | translate }}</th>
              <td mat-cell *matCellDef="let c">{{ 'recruitment.enums.source.' + c.source | translate }}</td>
            </ng-container>
            <ng-container matColumnDef="apps">
              <th mat-header-cell *matHeaderCellDef class="ess-num">{{ 'recruitment.applications.title' | translate }}</th>
              <td mat-cell *matCellDef="let c" class="ess-num">{{ c.applicationsCount }}</td>
            </ng-container>
            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>{{ 'recruitment.common.addedOn' | translate }}</th>
              <td mat-cell *matCellDef="let c">{{ c.createdAt | localizedDate: 'dd/MM/yyyy' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator *ngIf="total > pageSize" [length]="total" [pageSize]="pageSize" [pageIndex]="pageIndex - 1" [pageSizeOptions]="[10, 25, 50]" (page)="page($event)"></mat-paginator>
        <ng-template #empty><div class="ess-empty"><mat-icon>person_search</mat-icon><p>{{ 'recruitment.candidates.empty' | translate }}</p></div></ng-template>
      </mat-card-content>
    </mat-card>`,
})
export class CandidatesListComponent extends BaseService implements OnInit {
  rows: CandidateListItem[] = [];
  sources = CandidateSources;
  loading = false;
  search = '';
  source: string | null = null;
  pageIndex = 1;
  pageSize = 25;
  total = 0;
  columns = ['name', 'contact', 'job', 'source', 'apps', 'date'];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService) {
    super(injector);
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getCandidates, [
      { key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }, { key: 'search', value: this.search }, { key: 'source', value: this.source },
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
//  New / edit candidate (HR)
// =====================================================================================

@Component({
  selector: 'app-rec-candidate-edit',
  template: `
    <a class="ess-back-link" [routerLink]="id ? ['/recruitment/candidates', id] : ['/recruitment/candidates']"><mat-icon>arrow_back</mat-icon>{{ 'recruitment.candidates.back' | translate }}</a>
    <div class="ess-page-header">
      <div><h2 class="ess-page-title">{{ (id ? 'recruitment.candidates.edit' : 'recruitment.candidates.add') | translate }}</h2>
        <div class="ess-page-subtitle">{{ 'recruitment.candidates.editHint' | translate }}</div></div>
      <div class="ess-page-actions"><button mat-flat-button color="primary" [disabled]="saving" (click)="save()"><mat-icon>save</mat-icon>{{ 'actions.save' | translate }}</button></div>
    </div>
    <mat-progress-bar mode="indeterminate" *ngIf="saving"></mat-progress-bar>
    <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <app-rec-profile-form [profile]="profile" [showSource]="true" [emailReadonly]="emailLocked"></app-rec-profile-form>
      </mat-card-content>
    </mat-card>`,
})
export class CandidateEditComponent extends BaseService implements OnInit {
  @ViewChild(RecProfileFormComponent) form!: RecProfileFormComponent;
  id = 0;
  profile: Candidate | null = null;
  emailLocked = false;
  saving = false;
  errors: string[] = [];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService) {
    super(injector);
  }

  ngOnInit(): void {
    this.id = +(this.activatedRoute.snapshot.paramMap.get('id') ?? 0);
    if (!this.id) return;
    this.http.GET(RecruitmentController.getCandidate(this.id)).subscribe((res) => {
      if (!this.alert.fromResponse(res)) return;
      this.profile = res.data;
      this.emailLocked = this.profile!.source === 'CareersPortal';
    });
  }

  save(): void {
    this.errors = [];
    const v = this.form.value();
    if (!v) { this.errors = ['recruitment.common.fixErrors']; return; }
    this.saving = true;
    this.http.POST(RecruitmentController.saveCandidate, { ...v, id: this.id }).subscribe(async (res) => {
      this.saving = false;
      if (!res.isSuccess) {
        if (res.error?.existingId && (await this.alert.confirm('recruitment.candidates.openExisting'))) {
          this.router.navigate(['/recruitment/candidates', res.error.existingId]);
          return;
        }
        this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])];
        return;
      }
      this.alert.success('shared.savedSuccessfully');
      this.router.navigate(['/recruitment/candidates', res.data.id]);
    });
  }
}

// =====================================================================================
//  Add the candidate to a job opening
// =====================================================================================

@Component({
  selector: 'app-rec-add-application-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'recruitment.candidates.addToOpening' | translate }}</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'recruitment.openings.opening' | translate }}</mat-label>
        <mat-select [(value)]="model.jobOpeningId" required>
          <mat-option *ngFor="let o of openings" [value]="o.id">{{ o.referenceNumber }} · {{ o.title }}</mat-option>
        </mat-select>
        <mat-hint *ngIf="!openings.length">{{ 'recruitment.candidates.noOpenOpenings' | translate }}</mat-hint>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'recruitment.common.source' | translate }}</mat-label>
        <mat-select [(value)]="model.source">
          <mat-option *ngFor="let s of sources" [value]="s">{{ 'recruitment.enums.source.' + s | translate }}</mat-option>
        </mat-select>
      </mat-form-field>
      <app-rec-user-picker *ngIf="model.source === 'Referral'" [(ngModel)]="model.referredByUserId" label="recruitment.candidates.referredBy" [required]="true"></app-rec-user-picker>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'recruitment.applications.note' | translate }}</mat-label>
        <textarea matInput rows="2" maxlength="3000" [(ngModel)]="model.note"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!model.jobOpeningId || (model.source === 'Referral' && !model.referredByUserId)" (click)="ref.close(model)">{{ 'actions.add' | translate }}</button>
    </mat-dialog-actions>`,
})
export class AddApplicationDialogComponent implements OnInit {
  openings: OpeningListItem[] = [];
  sources = CandidateSources.filter((s) => s !== 'CareersPortal');
  model: any = { candidateId: this.data.candidateId, jobOpeningId: null, source: 'Manual', referredByUserId: null, note: '' };

  constructor(@Inject(MAT_DIALOG_DATA) public data: { candidateId: number }, public ref: MatDialogRef<AddApplicationDialogComponent>, private http: HttpService) {}

  ngOnInit(): void {
    this.http.GET(RecruitmentController.getOpenings, [{ key: 'status', value: 'Published' }, { key: 'pageSize', value: 200 }]).subscribe((res) => {
      this.openings = res.data ?? [];
    });
  }
}

// =====================================================================================
//  Candidate details
// =====================================================================================

@Component({
  selector: 'app-rec-candidate-details',
  templateUrl: './candidate-details.component.html',
})
export class CandidateDetailsComponent extends BaseService implements OnInit {
  id = 0;
  c?: Candidate;
  loading = false;
  appColumns = ['number', 'job', 'stage', 'date'];

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog) {
    super(injector);
  }

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe((p) => { this.id = +(p.get('id') ?? 0); this.load(); });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getCandidate(this.id)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.c = res.data;
    });
  }

  addToOpening(): void {
    this.dialog.open(AddApplicationDialogComponent, { width: '520px', maxWidth: '95vw', data: { candidateId: this.id } }).afterClosed().subscribe((m) => {
      if (!m) return;
      this.http.POST(RecruitmentController.addApplication, m).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.candidates.applicationAdded')) this.load();
      });
    });
  }
}
