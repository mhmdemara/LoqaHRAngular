import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { ScreeningForm, ScreeningRecommendations } from '../recruitment.models';

/** Weighted screening of one application. Suggestions help; the recruiter decides. */
@Component({
  selector: 'app-rec-screening-panel',
  template: `
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <ng-container *ngIf="form">
      <div class="rec-lines-head">
        <div class="ess-sub">{{ 'recruitment.screening.template' | translate }}: <b>{{ form.templateName }}</b>
          <ng-container *ngIf="form.saved"> · {{ form.scoredByName }} {{ form.scoredAt | localizedDate: 'dd/MM/yyyy HH:mm' }}</ng-container></div>
        <div class="rec-score-big" [ngClass]="tone(total)">{{ total | number: '1.0-1' }}<small>/100</small></div>
      </div>
      <div class="ess-note"><mat-icon>tips_and_updates</mat-icon>{{ 'recruitment.screening.assistNote' | translate }}</div>

      <div class="rec-screen-line" *ngFor="let l of form.lines">
        <div class="rec-screen-head">
          <div>
            <span class="f-w-600">{{ ar && l.nameAr ? l.nameAr : l.name }}</span>
            <span class="ess-chip">{{ l.weight }}%</span>
            <div class="ess-sub" *ngIf="l.hint">{{ l.hint }}</div>
          </div>
          <div class="rec-score-pills" role="radiogroup" [attr.aria-label]="l.name">
            <button type="button" *ngFor="let s of [1, 2, 3, 4, 5]" role="radio" [attr.aria-checked]="l.score === s" [disabled]="!form.canEdit"
              [class.active]="l.score === s" [class.suggested]="l.suggestedScore === s && l.score !== s" (click)="l.score = s">{{ s }}</button>
          </div>
        </div>
        <div class="rec-suggestion" *ngIf="l.suggestionReason">
          <mat-icon>auto_awesome</mat-icon>
          <span>{{ ar ? l.suggestionReasonAr : l.suggestionReason }}</span>
          <ng-container *ngIf="l.suggestedScore">
            · {{ 'recruitment.screening.suggested' | translate }} <b>{{ l.suggestedScore }}</b>
            <button mat-button color="primary" class="rec-mini-btn" *ngIf="form.canEdit && l.score !== l.suggestedScore" (click)="l.score = l.suggestedScore!">{{ 'recruitment.screening.use' | translate }}</button>
          </ng-container>
        </div>
        <input class="rec-input w-100 m-t-8" [(ngModel)]="l.comment" maxlength="500" [disabled]="!form.canEdit" [placeholder]="'recruitment.screening.comment' | translate" [attr.aria-label]="'recruitment.screening.comment' | translate" />
      </div>

      <div class="rec-subsection">
        <div class="f-w-600 m-b-8">{{ 'recruitment.screening.recommendation' | translate }}</div>
        <mat-button-toggle-group [value]="recommendation" (change)="recommendation = $event.value" [disabled]="!form.canEdit">
          <mat-button-toggle *ngFor="let r of recs" [value]="r">{{ 'recruitment.enums.screening.' + r | translate }}</mat-button-toggle>
        </mat-button-toggle-group>
        <mat-form-field appearance="outline" class="w-100 m-t-12">
          <mat-label>{{ 'recruitment.screening.notes' | translate }}</mat-label>
          <textarea matInput rows="2" maxlength="2000" [(ngModel)]="notes" [disabled]="!form.canEdit"></textarea>
          <mat-hint *ngIf="applyToStage && recommendation !== 'Shortlist'">{{ 'recruitment.screening.notesAsReason' | translate }}</mat-hint>
        </mat-form-field>
        <mat-checkbox color="primary" class="m-r-16" *ngIf="applyToStage && recommendation === 'Reject'" [(ngModel)]="notifyCandidate" [disabled]="!form.canEdit">{{ 'recruitment.applications.notifyCandidate' | translate }}</mat-checkbox>
        <mat-checkbox color="primary" [(ngModel)]="applyToStage" [disabled]="!form.canEdit">{{ 'recruitment.screening.applyToStage' | translate: { stage: ('recruitment.stages.' + targetStage | translate) } }}</mat-checkbox>
        <div class="ess-note error m-t-12" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
        <div class="ess-form-actions" *ngIf="form.canEdit">
          <button mat-flat-button color="primary" [disabled]="saving || !recommendation" (click)="save()"><mat-icon>save</mat-icon>{{ 'recruitment.screening.save' | translate }}</button>
        </div>
      </div>
    </ng-container>`,
})
export class ScreeningPanelComponent implements OnChanges {
  @Input() applicationId!: number;
  @Output() changed = new EventEmitter<void>();

  form?: ScreeningForm;
  recs = ScreeningRecommendations;
  recommendation: string | null = null;
  notes = '';
  applyToStage = true;
  notifyCandidate = true;
  loading = false;
  saving = false;
  errors: string[] = [];

  constructor(private http: HttpService, private alert: AlertService, private translate: TranslateService) {}

  get ar(): boolean { return this.translate.currentLang === 'ar'; }

  get targetStage(): string {
    return this.recommendation === 'Reject' ? 'Rejected' : this.recommendation === 'Hold' ? 'OnHold' : 'Shortlisted';
  }

  /** Same formula as the server: sum(weight × score / 5) / sum(weights) × 100. */
  get total(): number {
    if (!this.form) return 0;
    const w = this.form.lines.reduce((s, l) => s + l.weight, 0);
    return w ? this.form.lines.reduce((s, l) => s + (l.weight * (l.score ?? 0)) / 5, 0) / w * 100 : 0;
  }

  tone(v: number): string { return v >= 70 ? 'good' : v >= 50 ? 'mid' : 'low'; }

  ngOnChanges(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getScreening(this.applicationId)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.form = res.data;
      this.recommendation = this.form!.recommendation ?? null;
      this.notes = this.form!.notes ?? '';
    });
  }

  save(): void {
    if (!this.form) return;
    this.errors = [];
    if (this.form.lines.some((l) => l.criterionId && !l.score)) { this.errors = ['recruitment.screening.scoreAll']; return; }
    if (this.applyToStage && this.recommendation !== 'Shortlist' && !this.notes.trim()) { this.errors = ['recruitment.screening.notesRequired']; return; }
    this.saving = true;
    this.http.POST(RecruitmentController.saveScreening, {
      applicationId: this.applicationId, recommendation: this.recommendation, notes: this.notes, applyToStage: this.applyToStage, notifyCandidate: this.notifyCandidate,
      scores: this.form.lines.filter((l) => l.criterionId).map((l) => ({ criterionId: l.criterionId, score: l.score, comment: l.comment })),
    }).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) { this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])]; return; }
      this.alert.success('recruitment.screening.saved');
      this.load();
      this.changed.emit();
    });
  }
}
