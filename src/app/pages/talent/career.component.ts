import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { TalentController } from 'src/base/APIs/TalentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { JobProfile, listOf, withDetails } from '../performance/performance.models';
import { PerfNoteDialogComponent } from '../performance/perf-shared.component';
import { CareerPath, InternalOpening, MOVES, MyCareer, MyInternalApplication, boxTone } from './talent.models';

/** /talent/career — my career (?employee=id: an employee of my team / HR): next jobs, competency gaps, openings. */
@Component({
  selector: 'app-my-career',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="c">
          <div class="perf-head">
            <span class="who">{{ c.employee.name }}</span>
            <span class="muted-text">{{ c.jobTitle || c.employee.jobName || '—' }}</span>
            <span class="box-pill" [ngClass]="tone(c.latestBox)" *ngIf="c.latestBox" [title]="('talent.box.' + c.latestBox) | translate">{{ c.latestBox }}</span>
            <span class="spacer"></span>
            <button mat-stroked-button routerLink="/talent/opportunities" *ngIf="mine"><mat-icon>work_outline</mat-icon>{{ 'talent.opportunities' | translate }}</button>
          </div>
          <div class="callout ok" *ngIf="c.successorFor.length">{{ 'talent.youSucceed' | translate: { jobs: c.successorFor.join('، ') } }}</div>
          <div class="callout warn" *ngIf="!c.jobPositionId">{{ 'talent.noJobPosition' | translate }}</div>
          <div class="empty" *ngIf="c.jobPositionId && !c.nextJobs.length">{{ 'talent.noPaths' | translate }}</div>
          <div class="cards m-t-12">
            <div class="card" *ngFor="let n of c.nextJobs">
              <div class="c-top">
                <span class="c-title">{{ n.path.toTitle }}</span>
                <span class="pst" [ngClass]="n.path.moveType === 'Promotion' ? 'ok' : 'info'">{{ ('talent.move.' + n.path.moveType) | translate }}</span>
              </div>
              <div class="c-meta">
                <ng-container *ngIf="n.path.typicalYears != null">{{ 'talent.typicalYears' | translate: { n: n.path.typicalYears } }}</ng-container>
                <ng-container *ngIf="n.openOpenings"> · <a routerLink="/talent/opportunities">{{ 'talent.openNow' | translate: { n: n.openOpenings } }}</a></ng-container>
              </div>
              <div class="c-meta pre" *ngIf="n.path.notes">{{ n.path.notes }}</div>
              <ng-container *ngIf="n.fit != null">
                <div class="c-meta">{{ 'talent.readinessFit' | translate }}</div>
                <app-perf-meter [value]="n.fit"></app-perf-meter>
              </ng-container>
              <table class="lines next-job" *ngIf="n.gaps.length">
                <thead><tr><th>{{ 'talent.competency' | translate }}</th><th>{{ 'talent.required' | translate }}</th><th>{{ 'talent.current' | translate }}</th><th>{{ 'talent.gap' | translate }}</th></tr></thead>
                <tbody>
                  <tr *ngFor="let g of n.gaps">
                    <td>{{ g.competencyName }}</td>
                    <td dir="ltr">{{ g.requiredLevel }}</td>
                    <td dir="ltr">{{ g.currentLevel ?? '—' }}</td>
                    <td><span class="gap-pill" [class.zero]="!g.gap">{{ g.gap }}</span></td>
                  </tr>
                </tbody>
              </table>
              <div class="c-actions" *ngIf="mine && hasGap(n)">
                <button mat-button routerLink="/performance/my-idp"><mat-icon>trending_up</mat-icon>{{ 'talent.planDevelopment' | translate }}</button>
                <button mat-button routerLink="/learning/catalog"><mat-icon>menu_book</mat-icon>{{ 'talent.findCourses' | translate }}</button>
              </div>
            </div>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./talent.scss'],
})
export class MyCareerComponent implements OnInit {
  c: MyCareer | null = null;
  loading = false;
  mine = true;
  tone = boxTone;

  constructor(private http: HttpService, private alert: AlertService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((q) => {
      const id = +(q.get('employee') ?? 0);
      this.mine = !id;
      this.loading = true;
      this.http.GET(TalentController.career, [{ key: 'employeeId', value: id }]).subscribe((res) => {
        this.loading = false;
        if (res?.isSuccess) this.c = res.data;
        else this.alert.fromResponse(res);
      });
    });
  }

  hasGap = (n: { gaps: { gap: number }[] }) => n.gaps.some((g) => g.gap > 0);
}

/** /talent/opportunities — internal openings and my internal applications. */
@Component({
  selector: 'app-internal-opportunities',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms">
          <mat-tab [label]="'talent.openJobs' | translate">
            <div class="rec-toolbar">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
                <mat-label>{{ 'talent.searchJobs' | translate }}</mat-label>
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="search" />
              </mat-form-field>
              <mat-checkbox [(ngModel)]="pathOnly">{{ 'talent.myPathOnly' | translate }}</mat-checkbox>
            </div>
            <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
            <div class="cards" *ngIf="shown.length; else none">
              <div class="card" *ngFor="let o of shown">
                <div class="c-top">
                  <span class="c-title">{{ title(o) }}</span>
                  <span class="pst ok" *ngIf="o.matchesMyPath">{{ 'talent.onMyPath' | translate }}</span>
                </div>
                <div class="c-meta">{{ o.referenceNumber }} · {{ o.departmentCode }}<ng-container *ngIf="o.workLocation"> · {{ o.workLocation }}</ng-container></div>
                <div class="c-meta" *ngIf="o.closeDate">{{ 'talent.closesOn' | translate }} {{ o.closeDate | date: 'yyyy-MM-dd' }}</div>
                <div class="c-meta" *ngIf="o.minExperienceYears">{{ 'talent.minExperience' | translate: { n: o.minExperienceYears } }}</div>
                <div class="small pre" *ngIf="open === o.id">
                  <ng-container *ngIf="o.description">{{ o.description }}</ng-container>
                  <ng-container *ngIf="o.requirements"><div class="section-label">{{ 'talent.requirements' | translate }}</div>{{ o.requirements }}</ng-container>
                </div>
                <div class="c-actions">
                  <button mat-button (click)="open = open === o.id ? 0 : o.id">{{ (open === o.id ? 'talent.less' : 'talent.details') | translate }}</button>
                  <span class="pst info" *ngIf="o.myStatus">{{ ('talent.appStatus.' + o.myStatus) | translate }} · {{ o.myApplicationNumber }}</span>
                  <button mat-flat-button color="primary" *ngIf="!o.myStatus" (click)="apply(o)">{{ 'talent.apply' | translate }}</button>
                </div>
              </div>
            </div>
            <ng-template #none><div class="empty" *ngIf="!loading">{{ 'talent.noOpenings' | translate }}</div></ng-template>
          </mat-tab>
          <mat-tab [label]="'talent.myApplications' | translate">
            <table class="lines m-t-12" *ngIf="apps.length; else noApps">
              <thead><tr><th>{{ 'talent.applicationNo' | translate }}</th><th>{{ 'talent.job' | translate }}</th><th>{{ 'talent.appliedAt' | translate }}</th><th>{{ 'records.status' | translate }}</th><th></th></tr></thead>
              <tbody>
                <tr *ngFor="let a of apps">
                  <td dir="ltr">{{ a.applicationNumber }}</td>
                  <td>{{ a.jobTitle }} <small class="muted-text">{{ a.referenceNumber }}</small></td>
                  <td class="nowrap">{{ a.appliedAt | date: 'yyyy-MM-dd' }}</td>
                  <td><span class="pst" [ngClass]="appTone(a.status)">{{ ('talent.appStatus.' + a.status) | translate }}</span></td>
                  <td class="act"><button mat-button color="warn" *ngIf="a.status === 'Submitted' || a.status === 'Interview'" (click)="withdraw(a)">{{ 'talent.withdraw' | translate }}</button></td>
                </tr>
              </tbody>
            </table>
            <ng-template #noApps><div class="empty">{{ 'talent.noApplications' | translate }}</div></ng-template>
          </mat-tab>
        </mat-tab-group>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./talent.scss'],
})
export class OpportunitiesComponent implements OnInit {
  openings: InternalOpening[] = [];
  apps: MyInternalApplication[] = [];
  loading = false;
  search = '';
  pathOnly = false;
  open = 0;
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private translate: TranslateService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(TalentController.opportunities).subscribe((res) => {
      this.loading = false;
      this.openings = listOf<InternalOpening>(res);
    });
    this.http.GET(TalentController.myApplications).subscribe((res) => (this.apps = listOf<MyInternalApplication>(res)));
  }

  title = (o: InternalOpening) => (this.translate.currentLang === 'ar' && o.titleAr ? o.titleAr : o.title);
  appTone = (s: string) => (s === 'Hired' || s === 'Offer' ? 'ok' : s === 'NotSelected' ? 'bad' : s === 'Withdrawn' ? '' : 'info');

  get shown(): InternalOpening[] {
    const s = this.search.trim().toLowerCase();
    return this.openings.filter(
      (o) => (!this.pathOnly || o.matchesMyPath) && (!s || o.title.toLowerCase().includes(s) || (o.titleAr ?? '').includes(s) || o.departmentCode.toLowerCase().includes(s)),
    );
  }

  apply(o: InternalOpening): void {
    this.dialog
      .open(PerfNoteDialogComponent, {
        width: '560px',
        data: { title: 'talent.applyTitle', label: 'talent.coverLetter', hint: 'talent.applyHint', confirm: 'talent.apply' },
      })
      .afterClosed()
      .subscribe((text) => {
        if (text === undefined) return;
        this.http.POST(TalentController.apply, { openingId: o.id, coverLetter: text }).subscribe((res) => this.alert.fromResponse(res, 'talent.applied') && this.load());
      });
  }

  async withdraw(a: MyInternalApplication): Promise<void> {
    if (!(await this.alert.confirm('talent.confirmWithdraw', { name: a.jobTitle }, 'talent.withdraw', true))) return;
    this.http.POST(TalentController.withdraw, a.id).subscribe((res) => this.alert.fromResponse(res, 'talent.withdrawn') && this.load());
  }
}

/** /talent/admin/paths — career paths between job positions (HR). */
@Component({
  selector: 'app-career-paths',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="note"><mat-icon>info</mat-icon>{{ 'talent.pathsHint' | translate }}</div>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'talent.searchJobs' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'talent.addPath' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <table class="lines" *ngIf="shown.length; else none">
          <thead><tr><th>{{ 'talent.fromJob' | translate }}</th><th>{{ 'talent.toJob' | translate }}</th><th>{{ 'talent.moveType' | translate }}</th><th>{{ 'talent.years' | translate }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let p of shown">
              <td><b>{{ p.fromTitle }}</b></td>
              <td>{{ p.toTitle }}<small class="muted-text d-block pre" *ngIf="p.notes">{{ p.notes }}</small></td>
              <td><span class="pst" [ngClass]="p.moveType === 'Promotion' ? 'ok' : 'info'">{{ ('talent.move.' + p.moveType) | translate }}</span></td>
              <td dir="ltr">{{ p.typicalYears ?? '—' }}</td>
              <td class="act">
                <button mat-icon-button (click)="edit(p)"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button color="warn" (click)="remove(p)"><mat-icon>delete_outline</mat-icon></button>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'talent.noPathsAdmin' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./talent.scss'],
})
export class CareerPathsComponent implements OnInit {
  paths: CareerPath[] = [];
  loading = false;
  search = '';

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(TalentController.paths).subscribe((res) => {
      this.loading = false;
      this.paths = listOf<CareerPath>(res);
    });
  }

  get shown(): CareerPath[] {
    const s = this.search.trim().toLowerCase();
    return this.paths.filter((p) => !s || p.fromTitle.toLowerCase().includes(s) || p.toTitle.toLowerCase().includes(s));
  }

  edit(p: CareerPath | null): void {
    this.dialog.open(PathDialogComponent, { width: '560px', data: p }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async remove(p: CareerPath): Promise<void> {
    if (!(await this.alert.confirm('talent.confirmDeletePath', { from: p.fromTitle, to: p.toTitle }, 'actions.delete', true))) return;
    this.http.POST(TalentController.deletePath, p.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }
}

@Component({
  selector: 'app-path-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'talent.editPath' : 'talent.addPath') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.fromJob' | translate }}</mat-label>
        <mat-select [(ngModel)]="m.fromJobPositionId" required>
          <mat-option *ngFor="let j of jobs" [value]="j.jobPositionId">{{ j.title }}</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.toJob' | translate }}</mat-label>
        <mat-select [(ngModel)]="m.toJobPositionId" required>
          <mat-option *ngFor="let j of jobs" [value]="j.jobPositionId" [disabled]="j.jobPositionId === m.fromJobPositionId">{{ j.title }}</mat-option>
        </mat-select>
      </mat-form-field>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.moveType' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.moveType">
            <mat-option *ngFor="let t of moves" [value]="t">{{ ('talent.move.' + t) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.years' | translate }}</mat-label>
          <input matInput type="number" min="0" max="40" step="0.5" [(ngModel)]="m.typicalYears" dir="ltr" />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.notes' | translate }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="m.notes" maxlength="1000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.fromJobPositionId || !m.toJobPositionId || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./talent.scss'],
})
export class PathDialogComponent implements OnInit {
  m: any;
  jobs: JobProfile[] = [];
  moves = MOVES;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<PathDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: CareerPath | null) {
    this.m = data ? { ...data } : { id: 0, fromJobPositionId: null, toJobPositionId: null, moveType: 'Promotion', typicalYears: null, notes: '' };
  }

  ngOnInit(): void {
    this.http.GET(PerformanceController.jobProfiles).subscribe((r) => (this.jobs = listOf<JobProfile>(r)));
  }

  save(): void {
    this.saving = true;
    const body = { ...this.m, typicalYears: this.m.typicalYears === '' || this.m.typicalYears == null ? null : +this.m.typicalYears };
    this.http.POST(TalentController.savePath, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}
