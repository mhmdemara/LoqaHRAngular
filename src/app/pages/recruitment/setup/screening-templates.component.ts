import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { CriterionTypes, ScreeningCriterion, ScreeningTemplate } from '../recruitment.models';

/** HR: weighted screening templates (section 9). */
@Component({
  selector: 'app-rec-screening-templates',
  template: `
    <app-page-header subtitleKey="recruitment.setup.screeningSubtitle">
      <button mat-flat-button color="primary" (click)="edit()"><mat-icon>add</mat-icon> {{ 'recruitment.setup.addTemplate' | translate }}</button>
    </app-page-header>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <div class="rec-template-grid">
      <mat-card class="cardWithShadow theme-card ess-card" *ngFor="let t of templates" [class.rec-inactive]="!t.isActive">
        <mat-card-content>
          <div class="rec-lines-head">
            <div class="ess-card-title"><mat-icon>rule</mat-icon>{{ t.name }}
              <span class="ess-badge bg-light-primary text-primary" *ngIf="t.isDefault">{{ 'recruitment.setup.default' | translate }}</span>
              <span class="ess-badge bg-light text-muted" *ngIf="!t.isActive">{{ 'statuses.InActive' | translate }}</span>
            </div>
            <div class="ess-actions">
              <button mat-icon-button (click)="edit(t)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
              <button mat-icon-button color="warn" *ngIf="!t.isDefault" (click)="remove(t)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
            </div>
          </div>
          <p class="ess-sub" *ngIf="t.description">{{ t.description }}</p>
          <div class="rec-weight-row" *ngFor="let c of t.criteria">
            <span class="rec-weight-name">{{ c.name }}<small class="text-muted"> · {{ 'recruitment.enums.criterion.' + c.type | translate }}</small></span>
            <mat-progress-bar mode="determinate" [value]="c.weight"></mat-progress-bar>
            <span class="rec-weight-val">{{ c.weight }}%</span>
          </div>
          <p class="ess-sub m-t-12">{{ 'recruitment.setup.usedBy' | translate: { n: t.usedBy } }}</p>
        </mat-card-content>
      </mat-card>
    </div>`,
})
export class ScreeningTemplatesComponent implements OnInit {
  templates: ScreeningTemplate[] = [];
  loading = false;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.screeningTemplates).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.templates = res.data ?? [];
    });
  }

  edit(t?: ScreeningTemplate): void {
    this.dialog.open(ScreeningTemplateDialogComponent, { width: '820px', maxWidth: '96vw', data: t ?? null }).afterClosed().subscribe((m) => {
      if (!m) return;
      this.http.POST(RecruitmentController.saveScreeningTemplate, m).subscribe((res) => {
        if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.load();
      });
    });
  }

  async remove(t: ScreeningTemplate): Promise<void> {
    if (!(await this.alert.confirm('recruitment.setup.confirmDeleteTemplate', { name: t.name }, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deleteScreeningTemplate(t.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.load();
    });
  }
}

@Component({
  selector: 'app-rec-screening-template-dialog',
  template: `
    <h2 mat-dialog-title>{{ (m.id ? 'recruitment.setup.editTemplate' : 'recruitment.setup.addTemplate') | translate }}</h2>
    <mat-dialog-content>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.name' | translate }}</mat-label><input matInput [(ngModel)]="m.name" maxlength="150" required /></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.setup.nameAr' | translate }}</mat-label><input matInput [(ngModel)]="m.nameAr" maxlength="150" dir="rtl" /></mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all"><mat-label>{{ 'recruitment.setup.description' | translate }}</mat-label><input matInput [(ngModel)]="m.description" maxlength="500" /></mat-form-field>
      </div>
      <div class="rec-edit-table-wrap">
        <table class="rec-edit-table">
          <thead><tr>
            <th>{{ 'recruitment.setup.criterion' | translate }} *</th><th>{{ 'recruitment.setup.nameAr' | translate }}</th>
            <th>{{ 'recruitment.setup.type' | translate }}</th><th class="ess-num">{{ 'recruitment.setup.weight' | translate }} %</th><th></th>
          </tr></thead>
          <tbody>
            <tr *ngFor="let c of m.criteria; let i = index">
              <td><input class="rec-input wide" [(ngModel)]="c.name" maxlength="120" [attr.aria-label]="'recruitment.setup.criterion' | translate" /></td>
              <td><input class="rec-input" [(ngModel)]="c.nameAr" maxlength="120" dir="rtl" [attr.aria-label]="'recruitment.setup.nameAr' | translate" /></td>
              <td><select class="rec-input" [(ngModel)]="c.type" [attr.aria-label]="'recruitment.setup.type' | translate">
                <option *ngFor="let t of types" [ngValue]="t">{{ 'recruitment.enums.criterion.' + t | translate }}</option></select></td>
              <td class="ess-num"><input class="rec-input num" type="number" min="1" max="100" [(ngModel)]="c.weight" [attr.aria-label]="'recruitment.setup.weight' | translate" /></td>
              <td><button mat-icon-button color="warn" (click)="m.criteria.splice(i, 1)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="rec-lines-head m-t-12">
        <button mat-stroked-button color="primary" (click)="add()"><mat-icon>add</mat-icon>{{ 'recruitment.setup.addCriterion' | translate }}</button>
        <span class="f-w-600" [class.text-error]="total !== 100" [class.text-success]="total === 100">{{ 'recruitment.setup.total' | translate }}: {{ total }}%</span>
      </div>
      <div class="m-t-12">
        <mat-slide-toggle color="primary" [(ngModel)]="m.isDefault">{{ 'recruitment.setup.makeDefault' | translate }}</mat-slide-toggle>
        <mat-slide-toggle color="primary" class="m-l-16" [(ngModel)]="m.isActive" [disabled]="m.isDefault">{{ 'statuses.Active' | translate }}</mat-slide-toggle>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!valid" (click)="ref.close(body())">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>`,
})
export class ScreeningTemplateDialogComponent {
  types = CriterionTypes;
  m: ScreeningTemplate;

  constructor(@Inject(MAT_DIALOG_DATA) data: ScreeningTemplate | null, public ref: MatDialogRef<ScreeningTemplateDialogComponent>) {
    this.m = data
      ? JSON.parse(JSON.stringify(data))
      : { id: 0, name: '', isDefault: false, isActive: true, totalWeight: 0, usedBy: 0, criteria: [] };
    if (!this.m.criteria.length) this.add();
  }

  get total(): number { return this.m.criteria.reduce((s, c) => s + (+c.weight || 0), 0); }
  get valid(): boolean { return !!this.m.name?.trim() && this.m.criteria.length > 0 && this.m.criteria.every((c) => c.name?.trim() && +c.weight > 0) && this.total === 100; }

  add(): void {
    this.m.criteria.push({ id: 0, name: '', type: 'Other', weight: Math.max(100 - this.total, 0), sortOrder: this.m.criteria.length + 1 } as ScreeningCriterion);
  }

  body(): ScreeningTemplate {
    return { ...this.m, criteria: this.m.criteria.map((c, i) => ({ ...c, weight: +c.weight, sortOrder: i + 1 })) };
  }
}
