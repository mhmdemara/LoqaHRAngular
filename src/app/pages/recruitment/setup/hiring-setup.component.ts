import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { RecruitmentAccessService } from '../common/recruitment-common';
import { errorsOf } from '../hiring/hiring.component';
import {
  AssignableParties, CandidateDocCategories, EmploymentTypes, Lookup, MessageTemplate, OnboardingCategories, OnboardingParties, OnboardingTaskTemplate, PartyAssignee,
  PreEmploymentTemplate, PreEmploymentTypes, RecLookups, TaskPriorities,
} from '../recruitment.models';

// =====================================================================================
//  Pre-employment checklists (HR)
// =====================================================================================

@Component({
  selector: 'app-rec-pre-templates',
  template: `
    <app-page-header subtitleKey="recruitment.pre.setupSubtitle">
      <button mat-flat-button color="primary" (click)="edit()"><mat-icon>add</mat-icon> {{ 'recruitment.pre.addTemplate' | translate }}</button>
    </app-page-header>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="rec-template-grid">
      <mat-card class="cardWithShadow theme-card ess-card" *ngFor="let t of templates" [class.rec-inactive]="!t.isActive">
        <mat-card-content>
          <div class="rec-lines-head">
            <div class="ess-card-title"><mat-icon>fact_check</mat-icon>{{ ar && t.nameAr ? t.nameAr : t.name }}
              <span class="ess-badge bg-light-primary text-primary" *ngIf="t.isDefault">{{ 'recruitment.setup.default' | translate }}</span></div>
            <div class="ess-actions">
              <button mat-icon-button (click)="edit(t)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
              <button mat-icon-button color="warn" *ngIf="!t.isDefault" (click)="remove(t)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
            </div>
          </div>
          <div class="ess-sub m-b-8" *ngIf="t.employmentType || t.departmentCode">{{ 'recruitment.pre.appliesTo' | translate }}:
            <ng-container *ngIf="t.employmentType">{{ 'recruitment.enums.employmentType.' + t.employmentType | translate }}</ng-container>
            <ng-container *ngIf="t.departmentCode"> · {{ t.departmentCode }}</ng-container></div>
          <div class="rec-check-line" *ngFor="let i of t.items">
            <mat-icon>{{ i.candidateUploads ? 'upload_file' : 'manage_search' }}</mat-icon>
            <span class="rec-grow">{{ ar && i.nameAr ? i.nameAr : i.name }}</span>
            <span class="ess-chip" *ngIf="i.isMandatory">{{ 'recruitment.pre.mandatory' | translate }}</span>
          </div>
        </mat-card-content>
      </mat-card>
    </div>`,
})
export class PreEmploymentTemplatesComponent implements OnInit {
  templates: PreEmploymentTemplate[] = [];
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private translate: TranslateService) {}

  get ar(): boolean { return this.translate.currentLang === 'ar'; }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.preEmploymentTemplates).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.templates = res.data ?? [];
    });
  }

  edit(t?: PreEmploymentTemplate): void {
    this.dialog.open(PreTemplateDialogComponent, { width: '900px', maxWidth: '96vw', data: t ?? null }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async remove(t: PreEmploymentTemplate): Promise<void> {
    if (!(await this.alert.confirm('recruitment.setup.confirmDeleteTemplate', { name: t.name }, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deletePreEmploymentTemplate(t.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.load();
    });
  }
}

@Component({
  selector: 'app-rec-pre-template-dialog',
  template: `
    <h2 mat-dialog-title>{{ (m.id ? 'recruitment.setup.editTemplate' : 'recruitment.pre.addTemplate') | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.name' | translate }}</mat-label><input matInput [(ngModel)]="m.name" maxlength="150" required /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.setup.nameAr' | translate }}</mat-label><input matInput [(ngModel)]="m.nameAr" maxlength="150" dir="rtl" /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.employmentType' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.employmentType"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
            <mat-option *ngFor="let e of employmentTypes" [value]="e">{{ 'recruitment.enums.employmentType.' + e | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.department' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.departmentCode"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
            <mat-option *ngFor="let d of departments" [value]="d.value">{{ d.name }}</mat-option></mat-select></mat-form-field>
      </div>
      <div class="rec-edit-table-wrap">
        <table class="rec-edit-table">
          <thead><tr><th>{{ 'recruitment.pre.item' | translate }} *</th><th>{{ 'recruitment.setup.nameAr' | translate }}</th><th>{{ 'recruitment.setup.type' | translate }}</th>
            <th>{{ 'recruitment.pre.docType' | translate }}</th><th>{{ 'recruitment.pre.mandatory' | translate }}</th><th>{{ 'recruitment.pre.byCandidate' | translate }}</th><th>{{ 'recruitment.pre.requiresExpiry' | translate }}</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let i of m.items; let n = index">
              <td><input class="rec-input wide" [(ngModel)]="i.name" maxlength="150" [attr.aria-label]="'recruitment.pre.item' | translate" /></td>
              <td><input class="rec-input" [(ngModel)]="i.nameAr" maxlength="150" dir="rtl" [attr.aria-label]="'recruitment.setup.nameAr' | translate" /></td>
              <td><select class="rec-input" [(ngModel)]="i.type" [attr.aria-label]="'recruitment.setup.type' | translate">
                <option *ngFor="let t of types" [ngValue]="t">{{ 'recruitment.enums.preType.' + t | translate }}</option></select></td>
              <td><select class="rec-input" [(ngModel)]="i.category" [disabled]="i.type !== 'Document' && i.type !== 'MedicalCheck'" [attr.aria-label]="'recruitment.pre.docType' | translate">
                <option *ngFor="let c of cats" [ngValue]="c">{{ 'recruitment.enums.fileCategory.' + c | translate }}</option></select></td>
              <td class="text-center"><mat-checkbox color="primary" [(ngModel)]="i.isMandatory"></mat-checkbox></td>
              <td class="text-center"><mat-checkbox color="primary" [(ngModel)]="i.candidateUploads"></mat-checkbox></td>
              <td class="text-center"><mat-checkbox color="primary" [(ngModel)]="i.requiresExpiry"></mat-checkbox></td>
              <td><button mat-icon-button color="warn" (click)="m.items.splice(n, 1)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <button mat-stroked-button color="primary" class="m-t-12" (click)="addItem()"><mat-icon>add</mat-icon>{{ 'recruitment.pre.addItem' | translate }}</button>
      <div class="m-t-12">
        <mat-slide-toggle color="primary" [(ngModel)]="m.isDefault">{{ 'recruitment.setup.makeDefault' | translate }}</mat-slide-toggle>
        <mat-slide-toggle color="primary" class="m-l-16" [(ngModel)]="m.isActive" [disabled]="m.isDefault">{{ 'statuses.Active' | translate }}</mat-slide-toggle>
      </div>
      <div class="ess-note error m-t-12" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!valid" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class PreTemplateDialogComponent {
  types = PreEmploymentTypes;
  cats = CandidateDocCategories;
  employmentTypes = EmploymentTypes;
  departments: Lookup[] = [];
  errors: string[] = [];
  m: PreEmploymentTemplate;

  constructor(@Inject(MAT_DIALOG_DATA) data: PreEmploymentTemplate | null, private ref: MatDialogRef<PreTemplateDialogComponent>, private http: HttpService,
    private alert: AlertService, rec: RecruitmentAccessService) {
    this.m = data ? JSON.parse(JSON.stringify(data)) : { id: 0, name: '', isDefault: false, isActive: true, items: [] };
    this.m.items.forEach((i) => (i.category ??= 'Other'));
    if (!this.m.items.length) this.addItem();
    rec.lookups().subscribe((l: RecLookups) => (this.departments = l.departments));
  }

  get valid(): boolean { return !!this.m.name?.trim() && this.m.items.length > 0 && this.m.items.every((i) => i.name?.trim()); }

  addItem(): void {
    this.m.items.push({ id: 0, name: '', type: 'Document', category: 'Other', isMandatory: true, candidateUploads: true, requiresExpiry: false, sortOrder: this.m.items.length + 1 });
  }

  save(): void {
    this.errors = [];
    this.http.POST(RecruitmentController.savePreEmploymentTemplate, this.m).subscribe((res) => {
      if (!res.isSuccess) { this.errors = errorsOf(res); return; }
      this.alert.success('shared.savedSuccessfully');
      this.ref.close(true);
    });
  }
}

// =====================================================================================
//  Onboarding setup: task templates + responsible employees (HR)
// =====================================================================================

@Component({
  selector: 'app-rec-onboarding-setup',
  template: `
    <app-page-header subtitleKey="recruitment.onboarding.setupSubtitle"></app-page-header>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="rec-lines-head">
          <div class="ess-card-title"><mat-icon>groups</mat-icon>{{ 'recruitment.onboarding.responsibles' | translate }}</div>
          <div class="ess-actions">
            <button mat-stroked-button (click)="addAssignee()"><mat-icon>person_add</mat-icon>{{ 'actions.add' | translate }}</button>
            <button mat-flat-button color="primary" (click)="saveAssignees()"><mat-icon>save</mat-icon>{{ 'actions.save' | translate }}</button>
          </div>
        </div>
        <div class="ess-note"><mat-icon>info</mat-icon>{{ 'recruitment.onboarding.responsiblesHint' | translate }}</div>
        <div class="rec-panel-edit" *ngFor="let a of assignees; let i = index">
          <mat-form-field appearance="outline" class="rec-role"><mat-label>{{ 'recruitment.onboarding.party' | translate }}</mat-label>
            <mat-select [(ngModel)]="a.party"><mat-option *ngFor="let p of assignable" [value]="p">{{ 'recruitment.enums.party.' + p | translate }}</mat-option></mat-select></mat-form-field>
          <mat-form-field appearance="outline" class="rec-role"><mat-label>{{ 'recruitment.common.branch' | translate }}</mat-label>
            <mat-select [(ngModel)]="a.branchId"><mat-option [value]="null">{{ 'recruitment.common.allBranches' | translate }}</mat-option>
              <mat-option *ngFor="let b of lookups.branches" [value]="+b.value">{{ b.name }}</mat-option></mat-select></mat-form-field>
          <app-rec-user-picker class="rec-grow" [(ngModel)]="a.userId" [initialName]="a.userName" label="recruitment.onboarding.assignee"></app-rec-user-picker>
          <button mat-icon-button color="warn" (click)="assignees.splice(i, 1)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
        </div>
        <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
      </mat-card-content>
    </mat-card>

    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="rec-lines-head">
          <div class="ess-card-title"><mat-icon>checklist</mat-icon>{{ 'recruitment.onboarding.templates' | translate }}</div>
          <button mat-flat-button color="primary" (click)="editTemplate()"><mat-icon>add</mat-icon>{{ 'recruitment.onboarding.addTemplate' | translate }}</button>
        </div>
        <div class="ess-table-wrap">
          <table class="rec-mini-table">
            <thead><tr><th>{{ 'recruitment.onboarding.task' | translate }}</th><th>{{ 'recruitment.onboarding.party' | translate }}</th><th class="ess-num">{{ 'recruitment.onboarding.dueDays' | translate }}</th>
              <th>{{ 'recruitment.onboarding.appliesTo' | translate }}</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let t of templates" [class.rec-inactive]="!t.isActive">
                <td><span class="f-w-600">{{ ar && t.nameAr ? t.nameAr : t.name }}</span> <span class="ess-chip" *ngIf="!t.isMandatory">{{ 'recruitment.onboarding.optional' | translate }}</span>
                  <span class="ess-chip muted" *ngIf="t.category && t.category !== 'General'">{{ 'recruitment.enums.taskCategory.' + t.category | translate }}</span></td>
                <td>{{ 'recruitment.enums.party.' + t.party | translate }}</td>
                <td class="ess-num">{{ t.dueDaysFromJoining > 0 ? '+' : '' }}{{ t.dueDaysFromJoining }}</td>
                <td>{{ t.departmentCode || t.jobTitle ? [t.departmentCode, t.jobTitle].join(' ') : ('shared.all' | translate) }}</td>
                <td class="ess-actions"><button mat-icon-button (click)="editTemplate(t)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button color="warn" (click)="removeTemplate(t)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </mat-card-content>
    </mat-card>`,
})
export class OnboardingSetupComponent implements OnInit {
  assignable = AssignableParties;
  assignees: PartyAssignee[] = [];
  templates: OnboardingTaskTemplate[] = [];
  lookups: RecLookups = { branches: [], departments: [], jobTitles: [], recruiters: [] };
  errors: string[] = [];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private rec: RecruitmentAccessService, private translate: TranslateService) {}

  get ar(): boolean { return this.translate.currentLang === 'ar'; }

  ngOnInit(): void {
    this.rec.lookups().subscribe((l) => (this.lookups = l));
    this.load();
  }

  load(): void {
    this.http.GET(RecruitmentController.onboardingAssignees).subscribe((res) => (this.assignees = res.isSuccess ? res.data ?? [] : []));
    this.http.GET(RecruitmentController.onboardingTemplates).subscribe((res) => (this.templates = res.isSuccess ? res.data ?? [] : []));
  }

  addAssignee(): void { this.assignees.push({ id: 0, party: 'It', userId: 0, branchId: null }); }

  saveAssignees(): void {
    this.errors = [];
    this.http.POST(RecruitmentController.saveOnboardingAssignees, this.assignees.map((a) => ({ party: a.party, userId: a.userId, branchId: a.branchId ?? null }))).subscribe((res) => {
      if (!res.isSuccess) { this.errors = errorsOf(res); return; }
      this.alert.success('shared.savedSuccessfully');
      this.load();
    });
  }

  editTemplate(t?: OnboardingTaskTemplate): void {
    this.dialog.open(OnboardingTemplateDialogComponent, { width: '640px', maxWidth: '95vw', data: { t: t ?? null, lookups: this.lookups } }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async removeTemplate(t: OnboardingTaskTemplate): Promise<void> {
    if (!(await this.alert.confirm('recruitment.setup.confirmDeleteTemplate', { name: t.name }, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deleteOnboardingTemplate(t.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.load();
    });
  }
}

@Component({
  selector: 'app-rec-onboarding-template-dialog',
  template: `
    <h2 mat-dialog-title>{{ (m.id ? 'recruitment.setup.editTemplate' : 'recruitment.onboarding.addTemplate') | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.task' | translate }}</mat-label><input matInput [(ngModel)]="m.name" maxlength="200" required /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.setup.nameAr' | translate }}</mat-label><input matInput [(ngModel)]="m.nameAr" maxlength="200" dir="rtl" /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.party' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.party"><mat-option *ngFor="let p of parties" [value]="p">{{ 'recruitment.enums.party.' + p | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.category' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.category"><mat-option *ngFor="let c of categories" [value]="c">{{ 'recruitment.enums.taskCategory.' + c | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.dueDays' | translate }}</mat-label>
          <input matInput type="number" min="-60" max="180" [(ngModel)]="m.dueDaysFromJoining" /><mat-hint>{{ 'recruitment.onboarding.dueDaysHint' | translate }}</mat-hint></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.onboarding.priority' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.priority"><mat-option *ngFor="let p of priorities" [value]="p">{{ 'recruitment.enums.priority.' + p | translate }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.branch' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.branchId"><mat-option [value]="null">{{ 'recruitment.common.allBranches' | translate }}</mat-option>
            <mat-option *ngFor="let b of data.lookups.branches" [value]="+b.value">{{ b.name }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.department' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.departmentCode"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
            <mat-option *ngFor="let d of data.lookups.departments" [value]="d.value">{{ d.name }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.jobTitle' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.jobTitle"><mat-option [value]="null">{{ 'shared.all' | translate }}</mat-option>
            <mat-option *ngFor="let j of data.lookups.jobTitles" [value]="j">{{ j }}</mat-option></mat-select></mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.setup.description' | translate }}</mat-label><textarea matInput rows="2" maxlength="1000" [(ngModel)]="m.description"></textarea></mat-form-field>
      </div>
      <div class="rec-toggle-row">
        <mat-checkbox color="primary" [(ngModel)]="m.isMandatory">{{ 'recruitment.onboarding.mandatory' | translate }}</mat-checkbox>
        <mat-slide-toggle color="primary" [(ngModel)]="m.isActive">{{ 'statuses.Active' | translate }}</mat-slide-toggle>
      </div>
      <div class="ess-note error" *ngIf="error"><mat-icon>error</mat-icon>{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.name.trim()" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class OnboardingTemplateDialogComponent {
  parties = OnboardingParties;
  categories = OnboardingCategories;
  priorities = TaskPriorities;
  m: OnboardingTaskTemplate;
  error = '';

  constructor(@Inject(MAT_DIALOG_DATA) public data: { t: OnboardingTaskTemplate | null; lookups: RecLookups }, private ref: MatDialogRef<OnboardingTemplateDialogComponent>, private http: HttpService, private alert: AlertService) {
    this.m = data.t ? { category: 'General', ...data.t } : { id: 0, name: '', party: 'Hr', category: 'General', priority: 'Normal', dueDaysFromJoining: 0, isMandatory: true, isActive: true, sortOrder: 50 };
  }

  save(): void {
    this.http.POST(RecruitmentController.saveOnboardingTemplate, { ...this.m, dueDaysFromJoining: +this.m.dueDaysFromJoining || 0 }).subscribe((res) => {
      if (!res.isSuccess) { this.error = res.message; return; }
      this.alert.success('shared.savedSuccessfully');
      this.ref.close(true);
    });
  }
}

// =====================================================================================
//  E-mail templates (HR)
// =====================================================================================

@Component({
  selector: 'app-rec-message-templates',
  template: `
    <app-page-header subtitleKey="recruitment.messages.subtitle"></app-page-header>
    <div class="rec-form-layout reverse">
      <mat-card class="cardWithShadow theme-card ess-card">
        <mat-card-content>
          <div class="rec-msg-item" *ngFor="let t of templates" [class.rec-selected]="t === sel" (click)="pick(t)" (keyup.enter)="pick(t)" tabindex="0" role="button">
            <div class="f-w-600">{{ 'recruitment.messages.events.' + t.eventKey | translate }}</div>
            <div class="ess-sub">{{ 'recruitment.messages.audience.' + t.audience | translate }}
              <span class="ess-chip" *ngIf="t.isCustom">{{ 'recruitment.messages.custom' | translate }}</span>
              <span class="ess-chip text-error" *ngIf="!t.isActive">{{ 'recruitment.messages.off' | translate }}</span></div>
          </div>
        </mat-card-content>
      </mat-card>
      <mat-card class="cardWithShadow theme-card ess-card" *ngIf="sel">
        <mat-card-content>
          <div class="rec-lines-head">
            <div class="ess-card-title"><mat-icon>mail</mat-icon>{{ 'recruitment.messages.events.' + sel.eventKey | translate }}</div>
            <mat-slide-toggle color="primary" [(ngModel)]="sel.isActive">{{ 'recruitment.messages.send' | translate }}</mat-slide-toggle>
          </div>
          <div class="ess-note warning" *ngIf="!sel.isActive"><mat-icon>notifications_off</mat-icon>{{ 'recruitment.messages.offHint' | translate }}</div>
          <mat-button-toggle-group [value]="lang" (change)="lang = $event.value" class="m-b-12">
            <mat-button-toggle value="ar">العربية</mat-button-toggle>
            <mat-button-toggle value="en">English</mat-button-toggle>
          </mat-button-toggle-group>
          <ng-container *ngIf="lang === 'en'">
            <mat-form-field appearance="outline" class="w-100"><mat-label>{{ 'recruitment.messages.subject' | translate }}</mat-label><input matInput [(ngModel)]="sel.subjectEn" maxlength="250" dir="ltr" /></mat-form-field>
            <mat-form-field appearance="outline" class="w-100"><mat-label>{{ 'recruitment.messages.body' | translate }} (HTML)</mat-label>
              <textarea #bodyEn matInput class="rec-code" rows="9" [(ngModel)]="sel.bodyEn" dir="ltr"></textarea></mat-form-field>
          </ng-container>
          <ng-container *ngIf="lang === 'ar'">
            <mat-form-field appearance="outline" class="w-100"><mat-label>{{ 'recruitment.messages.subject' | translate }}</mat-label><input matInput [(ngModel)]="sel.subjectAr" maxlength="250" dir="rtl" /></mat-form-field>
            <mat-form-field appearance="outline" class="w-100"><mat-label>{{ 'recruitment.messages.body' | translate }} (HTML)</mat-label>
              <textarea matInput class="rec-code" rows="9" [(ngModel)]="sel.bodyAr" dir="rtl"></textarea></mat-form-field>
          </ng-container>
          <div class="ess-sub m-b-8">{{ 'recruitment.setup.placeholders' | translate }}:</div>
          <div class="rec-toggle-row">
            <button type="button" class="ess-chip rec-chip-btn" *ngFor="let p of sel.placeholders" (click)="insert(p)">{{ ph(p) }}</button>
          </div>
          <div class="ess-note error" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
          <div class="ess-form-actions">
            <button mat-stroked-button *ngIf="sel.isCustom" (click)="reset()"><mat-icon>restart_alt</mat-icon>{{ 'recruitment.messages.reset' | translate }}</button>
            <button mat-stroked-button (click)="preview()"><mat-icon>visibility</mat-icon>{{ 'recruitment.setup.preview' | translate }}</button>
            <button mat-flat-button color="primary" (click)="save()"><mat-icon>save</mat-icon>{{ 'actions.save' | translate }}</button>
          </div>
          <div class="m-t-16" *ngIf="previewHtml">
            <div class="f-w-600 m-b-8">{{ previewSubject }}</div>
            <div class="rec-letter-preview"><div class="rec-letter" [attr.dir]="lang === 'ar' ? 'rtl' : 'ltr'" [innerHTML]="previewHtml"></div></div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>`,
})
export class MessageTemplatesComponent implements OnInit {
  templates: MessageTemplate[] = [];
  sel?: MessageTemplate;
  lang: 'en' | 'ar' = 'ar';
  errors: string[] = [];
  previewHtml: SafeHtml | null = null;
  previewSubject = '';

  constructor(private http: HttpService, private alert: AlertService, private sanitizer: DomSanitizer, translate: TranslateService) {
    this.lang = translate.currentLang === 'en' ? 'en' : 'ar';
  }

  ngOnInit(): void { this.load(); }

  load(key?: string): void {
    this.http.GET(RecruitmentController.messageTemplates).subscribe((res) => {
      if (!this.alert.fromResponse(res)) return;
      this.templates = res.data ?? [];
      this.pick(this.templates.find((t) => t.eventKey === (key ?? this.sel?.eventKey)) ?? this.templates[0]);
    });
  }

  pick(t: MessageTemplate): void {
    this.sel = t ? JSON.parse(JSON.stringify(t)) : undefined;
    this.errors = [];
    this.previewHtml = null;
  }

  ph(p: string): string { return '{{' + p + '}}'; }

  insert(p: string): void {
    if (!this.sel) return;
    const key = this.lang === 'en' ? 'bodyEn' : 'bodyAr';
    this.sel[key] = (this.sel[key] ?? '') + this.ph(p);
  }

  save(): void {
    if (!this.sel) return;
    this.errors = [];
    this.http.POST(RecruitmentController.saveMessageTemplate, this.sel).subscribe((res) => {
      if (!res.isSuccess) { this.errors = errorsOf(res); return; }
      this.alert.success('shared.savedSuccessfully');
      this.load(this.sel!.eventKey);
    });
  }

  async reset(): Promise<void> {
    if (!this.sel || !(await this.alert.confirm('recruitment.messages.confirmReset'))) return;
    this.http.POST(RecruitmentController.resetMessageTemplate(this.sel.eventKey)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.messages.resetDone')) this.load(this.sel!.eventKey);
    });
  }

  preview(): void {
    if (!this.sel) return;
    this.http.POST(RecruitmentController.previewMessageTemplate, this.sel).subscribe((res) => {
      if (!this.alert.fromResponse(res)) return;
      const ar = this.lang === 'ar';
      this.previewSubject = ar ? res.data.subjectAr : res.data.subjectEn;
      // cleaned on the server (scripts / handlers removed)
      this.previewHtml = this.sanitizer.bypassSecurityTrustHtml(ar ? res.data.bodyAr : res.data.bodyEn);
    });
  }
}
