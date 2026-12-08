import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Component, OnInit } from '@angular/core';
import { MatChipInputEvent } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AddApplicationDialogComponent } from '../candidates/candidates.component';
import { RecReasonDialogComponent, RecruitmentAccessService } from '../common/recruitment-common';
import { CandidateSources, ContactChannels, OpeningListItem, RecAccess, TagCount, TalentListItem, TalentProfile } from '../recruitment.models';

/** Section 16: search past candidates, tags, contact history, re-apply to a new job, anonymize. */
@Component({
  selector: 'app-rec-talent-pool',
  template: `
    <app-page-header subtitleKey="recruitment.talent.subtitle"></app-page-header>
    <mat-card class="cardWithShadow ess-filter-card">
      <mat-card-content>
        <div>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.talent.search' | translate }}</mat-label>
            <input matInput [(ngModel)]="f.search" (keyup.enter)="go()" /><mat-icon matSuffix>search</mat-icon></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.talent.skill' | translate }}</mat-label><input matInput [(ngModel)]="f.skill" (keyup.enter)="go()" /></mat-form-field>
          <mat-form-field appearance="outline" class="rec-narrow"><mat-label>{{ 'recruitment.talent.minYears' | translate }}</mat-label><input matInput type="number" min="0" [(ngModel)]="f.minYears" (keyup.enter)="go()" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.profile.city' | translate }}</mat-label><input matInput [(ngModel)]="f.city" (keyup.enter)="go()" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.source' | translate }}</mat-label>
            <mat-select [(value)]="f.source" (selectionChange)="go()"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
              <mat-option *ngFor="let s of sources" [value]="s">{{ 'recruitment.enums.source.' + s | translate }}</mat-option></mat-select></mat-form-field>
        </div>
        <div class="rec-toggle-row">
          <mat-slide-toggle color="primary" [(ngModel)]="f.availableOnly" (change)="go()">{{ 'recruitment.talent.available' | translate }}</mat-slide-toggle>
          <mat-slide-toggle color="primary" [(ngModel)]="f.previouslyShortlisted" (change)="go()">{{ 'recruitment.talent.silver' | translate }}</mat-slide-toggle>
          <mat-slide-toggle color="primary" *ngIf="access?.isHrAdmin" [(ngModel)]="f.retentionDue" (change)="go()">{{ 'recruitment.talent.retentionDue' | translate }}</mat-slide-toggle>
        </div>
        <div class="rec-toggle-row" *ngIf="tags.length">
          <span class="ess-sub">{{ 'recruitment.talent.tags' | translate }}:</span>
          <button type="button" class="ess-chip rec-chip-btn" *ngFor="let t of tags" [class.rec-chip-on]="f.tag === t.tag" (click)="f.tag = f.tag === t.tag ? null : t.tag; go()">#{{ t.tag }} <small>{{ t.count }}</small></button>
        </div>
      </mat-card-content>
    </mat-card>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="ess-empty" *ngIf="!loading && !rows.length"><mat-icon>person_search</mat-icon><p>{{ 'recruitment.talent.empty' | translate }}</p></div>

    <div class="rec-form-layout" [class.rec-no-side]="!sel">
      <div class="rec-form-main">
        <div class="rec-talent" *ngFor="let c of rows" [class.rec-selected]="sel?.id === c.id" (click)="open(c)" (keyup.enter)="open(c)" tabindex="0" role="button">
          <div class="rec-lines-head">
            <div>
              <span class="f-w-600">{{ c.fullName }}</span> <span class="ess-sub">{{ c.candidateNumber }}</span>
              <div class="ess-sub">{{ c.currentJobTitle || '—' }}<ng-container *ngIf="c.totalExperienceYears != null"> · {{ 'recruitment.talent.years' | translate: { n: c.totalExperienceYears } }}</ng-container>
                <ng-container *ngIf="c.city"> · {{ c.city }}</ng-container> · {{ 'recruitment.enums.source.' + c.source | translate }}</div>
            </div>
            <div class="rec-talent-scores">
              <span *ngIf="c.bestScreeningScore != null" [matTooltip]="'recruitment.screening.score' | translate"><mat-icon class="rec-inline-icon">rule</mat-icon>{{ c.bestScreeningScore | number: '1.0-0' }}</span>
              <span *ngIf="c.bestInterviewAverage != null" [matTooltip]="'recruitment.selection.interviewAvg' | translate"><mat-icon class="rec-inline-icon">star</mat-icon>{{ c.bestInterviewAverage | number: '1.1-1' }}</span>
            </div>
          </div>
          <div class="rec-toggle-row">
            <span class="ess-chip" *ngFor="let s of c.skills">{{ s }}</span>
            <span class="ess-chip rec-tag" *ngFor="let t of c.tags">#{{ t }}</span>
          </div>
          <div class="ess-sub" *ngIf="c.lastJobTitle">{{ 'recruitment.talent.last' | translate }}: {{ c.lastJobTitle }} ·
            <span class="rec-stage" [attr.data-stage]="c.lastStage">{{ 'recruitment.stages.' + c.lastStage | translate }}</span>
            · {{ c.lastActivityAt | localizedDate: 'dd/MM/yyyy' }}
            <span class="text-warning f-w-600" *ngIf="c.hasActiveApplication"> · {{ 'recruitment.talent.inProgress' | translate }}</span></div>
        </div>
        <mat-paginator *ngIf="total > pageSize" [length]="total" [pageSize]="pageSize" [pageIndex]="pageIndex - 1" [pageSizeOptions]="[20, 50]" (page)="page($event)"></mat-paginator>
      </div>

      <div class="rec-form-side" *ngIf="sel">
        <mat-card class="cardWithShadow theme-card ess-card rec-sticky">
          <mat-card-content>
            <div class="rec-lines-head">
              <div class="ess-card-title"><mat-icon>person</mat-icon>{{ sel.fullName }}</div>
              <button mat-icon-button (click)="sel = undefined; profile = undefined" [attr.aria-label]="'actions.close' | translate"><mat-icon>close</mat-icon></button>
            </div>
            <div class="ess-actions m-b-12">
              <a mat-stroked-button [routerLink]="['/recruitment/candidates', sel.id]"><mat-icon>open_in_new</mat-icon>{{ 'recruitment.talent.openProfile' | translate }}</a>
              <button mat-flat-button color="primary" (click)="addToOpening()"><mat-icon>work</mat-icon>{{ 'recruitment.candidates.addToOpening' | translate }}</button>
            </div>
            <ng-container *ngIf="profile">
              <div class="ess-note warning" *ngIf="profile.retentionDue"><mat-icon>auto_delete</mat-icon>{{ 'recruitment.talent.retentionNote' | translate }}</div>
              <mat-form-field appearance="outline" class="w-100">
                <mat-label>{{ 'recruitment.talent.tags' | translate }}</mat-label>
                <mat-chip-grid #grid [attr.aria-label]="'recruitment.talent.tags' | translate">
                  <mat-chip-row *ngFor="let t of profile.tags" (removed)="removeTag(t)">#{{ t }}<button matChipRemove [attr.aria-label]="'actions.delete' | translate"><mat-icon>cancel</mat-icon></button></mat-chip-row>
                  <input [matChipInputFor]="grid" [matChipInputSeparatorKeyCodes]="separators" (matChipInputTokenEnd)="addTag($event)" />
                </mat-chip-grid>
                <mat-hint>{{ 'recruitment.talent.tagsHint' | translate }}</mat-hint>
              </mat-form-field>

              <div class="f-w-600 m-t-12 m-b-8">{{ 'recruitment.talent.history' | translate }}</div>
              <div class="rec-note" *ngFor="let h of profile.history">
                <a [routerLink]="['/recruitment/applications', h.applicationId]">{{ h.jobReference }} · {{ h.jobTitle }}</a>
                <div class="ess-sub"><span class="rec-stage" [attr.data-stage]="h.stage">{{ 'recruitment.stages.' + h.stage | translate }}</span> · {{ h.appliedAt | localizedDate: 'dd/MM/yyyy' }}
                  <ng-container *ngIf="h.screeningScore != null"> · {{ 'recruitment.screening.score' | translate }} {{ h.screeningScore | number: '1.0-0' }}</ng-container>
                  <ng-container *ngIf="h.interviewAverage != null"> · {{ 'recruitment.interviews.average' | translate }} {{ h.interviewAverage }}</ng-container></div>
                <div class="ess-sub" *ngIf="h.lastReason">{{ h.lastReason }}</div>
              </div>

              <div class="f-w-600 m-t-12 m-b-8">{{ 'recruitment.talent.contacts' | translate }}</div>
              <div class="rec-contact-form">
                <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.talent.channel' | translate }}</mat-label>
                  <mat-select [(ngModel)]="contact.channel"><mat-option *ngFor="let ch of channels" [value]="ch">{{ 'recruitment.enums.channelContact.' + ch | translate }}</mat-option></mat-select></mat-form-field>
                <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.talent.aboutJob' | translate }}</mat-label>
                  <mat-select [(ngModel)]="contact.jobOpeningId"><mat-option [value]="null">—</mat-option>
                    <mat-option *ngFor="let o of openings" [value]="o.id">{{ o.referenceNumber }} · {{ o.title }}</mat-option></mat-select></mat-form-field>
                <mat-form-field appearance="outline" class="w-100"><mat-label>{{ 'recruitment.talent.note' | translate }}</mat-label>
                  <textarea matInput rows="2" maxlength="2000" [(ngModel)]="contact.note"></textarea></mat-form-field>
                <button mat-stroked-button color="primary" [disabled]="!contact.note.trim()" (click)="addContact()"><mat-icon>add_comment</mat-icon>{{ 'recruitment.talent.logContact' | translate }}</button>
              </div>
              <div class="rec-note" *ngFor="let x of profile.contacts">
                <div class="rec-tl-meta"><strong>{{ 'recruitment.enums.channelContact.' + x.channel | translate }}</strong> · {{ x.contactedAt | localizedDate: 'dd/MM/yyyy HH:mm' }} · {{ x.byName }}
                  <ng-container *ngIf="x.jobTitle"> · {{ x.jobTitle }}</ng-container></div>
                <p class="rec-pre">{{ x.note }}</p>
              </div>
              <button mat-button color="warn" class="m-t-12" *ngIf="profile.canAnonymize" (click)="anonymize()"><mat-icon>auto_delete</mat-icon>{{ 'recruitment.talent.anonymize' | translate }}</button>
            </ng-container>
          </mat-card-content>
        </mat-card>
      </div>
    </div>`,
})
export class TalentPoolComponent implements OnInit {
  rows: TalentListItem[] = [];
  tags: TagCount[] = [];
  openings: OpeningListItem[] = [];
  sources = CandidateSources;
  channels = ContactChannels;
  separators = [ENTER, COMMA];
  access?: RecAccess;
  f: any = { search: '', skill: '', minYears: null, city: '', source: null, tag: null, availableOnly: false, previouslyShortlisted: false, retentionDue: false };
  sel?: TalentListItem;
  profile?: TalentProfile;
  contact: any = { channel: 'Phone', note: '', jobOpeningId: null };
  pageIndex = 1;
  pageSize = 20;
  total = 0;
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private rec: RecruitmentAccessService) {}

  ngOnInit(): void {
    this.rec.access().subscribe((a) => (this.access = a));
    this.http.GET(RecruitmentController.getOpenings, [{ key: 'pageSize', value: 200 }]).subscribe((res) => (this.openings = res.data ?? []));
    this.loadTags();
    this.load();
  }

  loadTags(): void { this.http.GET(RecruitmentController.talentTags).subscribe((res) => (this.tags = res.isSuccess ? (res.data ?? []).slice(0, 30) : [])); }

  go(): void { this.pageIndex = 1; this.load(); }

  load(): void {
    this.loading = true;
    const p = Object.keys(this.f).map((key) => ({ key, value: this.f[key] === '' ? null : this.f[key] }));
    this.http.GET(RecruitmentController.talentSearch, [...p, { key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }]).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.rows = res.data ?? [];
      this.total = res.dataPages?.total ?? this.rows.length;
    });
  }

  page(e: PageEvent): void { this.pageIndex = e.pageIndex + 1; this.pageSize = e.pageSize; this.load(); }

  open(c: TalentListItem): void {
    this.sel = c;
    this.profile = undefined;
    this.http.GET(RecruitmentController.talentProfile(c.id)).subscribe((res) => { if (this.alert.fromResponse(res)) this.profile = res.data; });
  }

  private saveTags(tags: string[]): void {
    this.http.POST(RecruitmentController.talentSetTags(this.sel!.id), { tags }).subscribe((res) => {
      if (!this.alert.fromResponse(res)) return;
      this.profile!.tags = res.data ?? tags;
      this.sel!.tags = this.profile!.tags;
      this.loadTags();
    });
  }

  addTag(e: MatChipInputEvent): void {
    const v = (e.value || '').trim();
    e.chipInput?.clear();
    if (!v || !this.profile) return;
    this.saveTags([...this.profile.tags, v]);
  }

  removeTag(t: string): void { if (this.profile) this.saveTags(this.profile.tags.filter((x) => x !== t)); }

  addContact(): void {
    this.http.POST(RecruitmentController.talentAddContact(this.sel!.id), { ...this.contact, contactedAt: new Date().toISOString() }).subscribe((res) => {
      if (!this.alert.fromResponse(res, 'shared.savedSuccessfully')) return;
      this.contact = { channel: 'Phone', note: '', jobOpeningId: null };
      this.open(this.sel!);
    });
  }

  addToOpening(): void {
    this.dialog.open(AddApplicationDialogComponent, { width: '520px', maxWidth: '95vw', data: { candidateId: this.sel!.id } }).afterClosed().subscribe((m) => {
      if (!m) return;
      this.http.POST(RecruitmentController.addApplication, m).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.candidates.applicationAdded')) { this.load(); this.open(this.sel!); }
      });
    });
  }

  anonymize(): void {
    this.dialog.open(RecReasonDialogComponent, {
      width: '480px', maxWidth: '95vw', data: { titleKey: 'recruitment.talent.anonymize', messageKey: 'recruitment.talent.anonymizeNote', danger: true, confirmKey: 'recruitment.talent.anonymize' },
    }).afterClosed().subscribe((r) => {
      if (!r) return;
      this.http.POST(RecruitmentController.talentAnonymize(this.sel!.id), { reason: r.reason }).subscribe((res) => {
        if (!this.alert.fromResponse(res, 'recruitment.talent.anonymized')) return;
        this.sel = undefined;
        this.profile = undefined;
        this.load();
      });
    });
  }
}
