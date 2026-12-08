import { Component, Inject, Injector, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent } from '../common/recruitment-common';
import { CandidateComparison, HiringRecommendation, SelectionBoard, apiDate } from '../recruitment.models';

/** Final selection of one opening: side by side comparison + hiring recommendations (workflow). */
@Component({
  selector: 'app-rec-selection-board',
  template: `
    <a class="ess-back-link" [routerLink]="['/recruitment/openings', id]"><mat-icon>arrow_back</mat-icon>{{ 'recruitment.selection.backToOpening' | translate }}</a>
    <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
    <ng-container *ngIf="b">
      <div class="ess-page-header">
        <div>
          <h2 class="ess-page-title">{{ 'recruitment.selection.board' | translate }} · {{ b.title }}</h2>
          <div class="ess-page-subtitle">{{ b.referenceNumber }} · {{ 'recruitment.selection.slots' | translate: { open: b.openSlots, total: b.vacancies, hired: b.hiredCount } }}
            <ng-container *ngIf="b.salaryTo"> · {{ 'recruitment.selection.range' | translate }} {{ b.salaryFrom | number: '1.0-0' }} – {{ b.salaryTo | number: '1.0-0' }}</ng-container></div>
        </div>
      </div>
      <div class="ess-note warning" *ngIf="b.canManage && b.openSlots <= 0"><mat-icon>info</mat-icon>{{ 'recruitment.selection.noSlots' | translate }}</div>

      <mat-card class="cardWithShadow theme-card ess-card">
        <mat-card-content>
          <div class="ess-card-title"><mat-icon>compare_arrows</mat-icon>{{ 'recruitment.selection.comparison' | translate }}</div>
          <div class="ess-empty small" *ngIf="!b.candidates.length"><mat-icon>group_off</mat-icon><p>{{ 'recruitment.selection.noFinalists' | translate }}</p></div>
          <div class="table-responsive" *ngIf="b.candidates.length">
            <table class="rec-compare-table">
              <thead>
                <tr>
                  <th>{{ 'recruitment.common.candidate' | translate }}</th>
                  <th>{{ 'recruitment.applications.stage' | translate }}</th>
                  <th class="ess-num">{{ 'recruitment.screening.score' | translate }}</th>
                  <th class="ess-num">{{ 'recruitment.selection.interviewAvg' | translate }}</th>
                  <th>{{ 'recruitment.selection.panelVotes' | translate }}</th>
                  <th>{{ 'recruitment.selection.assessments' | translate }}</th>
                  <th class="ess-num">{{ 'recruitment.profile.experienceYears' | translate }}</th>
                  <th class="ess-num">{{ 'recruitment.applications.expectedSalary' | translate }}</th>
                  <th class="ess-num">{{ 'recruitment.profile.noticePeriod' | translate }}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let c of b.candidates" [class.rec-best]="c.applicationId === bestId">
                  <td>
                    <a class="f-w-600" [routerLink]="['/recruitment/applications', c.applicationId]">{{ c.candidateName }}</a>
                    <mat-icon class="rec-inline-icon text-warning" *ngIf="c.applicationId === bestId" [matTooltip]="'recruitment.selection.topScore' | translate">star</mat-icon>
                    <div class="ess-sub">{{ c.currentJobTitle }}</div>
                  </td>
                  <td><span class="rec-stage" [attr.data-stage]="c.stage">{{ 'recruitment.stages.' + c.stage | translate }}</span>
                    <div *ngIf="c.recommendationStatus"><app-status-badge [status]="c.recommendationStatus"></app-status-badge></div></td>
                  <td class="ess-num"><span [ngClass]="scoreTone(c.screeningScore, 100)">{{ c.screeningScore != null ? (c.screeningScore | number: '1.0-1') : '—' }}</span></td>
                  <td class="ess-num"><span [ngClass]="scoreTone(c.interviewAverage, 5)">{{ c.interviewAverage != null ? (c.interviewAverage | number: '1.1-2') : '—' }}</span>
                    <div class="ess-sub">{{ 'recruitment.selection.interviewsDone' | translate: { n: c.interviewsDone } }}</div></td>
                  <td>
                    <span class="rec-vote" *ngFor="let r of votes(c)" [ngClass]="r.cls" [matTooltip]="'recruitment.enums.interviewRec.' + r.key | translate">{{ r.n }}</span>
                    <span class="text-muted" *ngIf="!votes(c).length">—</span>
                  </td>
                  <td><span class="text-success" *ngIf="c.assessmentsPassed">✓ {{ c.assessmentsPassed }}</span>
                    <span class="text-error m-l-8" *ngIf="c.assessmentsFailed">✗ {{ c.assessmentsFailed }}</span>
                    <span class="text-muted" *ngIf="!c.assessmentsPassed && !c.assessmentsFailed">—</span></td>
                  <td class="ess-num">{{ c.totalExperienceYears ?? '—' }}</td>
                  <td class="ess-num" [class.text-error]="b.salaryTo && (c.expectedSalary || 0) > b.salaryTo">{{ (c.expectedSalary | number: '1.0-0') || '—' }}</td>
                  <td class="ess-num">{{ c.noticePeriodDays ?? '—' }}</td>
                  <td>
                    <button mat-flat-button color="primary" *ngIf="b.canManage && !c.recommendationStatus && b.openSlots > 0" (click)="recommend(c)">
                      <mat-icon>how_to_reg</mat-icon>{{ 'recruitment.selection.recommend' | translate }}</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card class="cardWithShadow theme-card ess-card">
        <mat-card-content>
          <div class="ess-card-title"><mat-icon>approval</mat-icon>{{ 'recruitment.selection.recommendations' | translate }}</div>
          <div class="text-muted" *ngIf="!b.recommendations.length">{{ 'recruitment.selection.noRecommendations' | translate }}</div>
          <div class="rec-recommendation" *ngFor="let r of b.recommendations">
            <div class="rec-lines-head">
              <div>
                <span class="f-w-600">{{ r.recommendationNumber }} · {{ r.candidateName }}</span>
                <app-status-badge [status]="r.status"></app-status-badge>
                <span class="ess-badge bg-light-error text-error" *ngIf="r.isAboveRange">{{ 'recruitment.selection.aboveRange' | translate }}</span>
                <div class="ess-sub">{{ r.createdByName }} · {{ r.createdAt | localizedDate: 'dd/MM/yyyy' }}
                  <ng-container *ngIf="r.proposedSalary"> · {{ 'recruitment.selection.proposedSalary' | translate }} {{ r.proposedSalary | number: '1.0-0' }}</ng-container>
                  <ng-container *ngIf="r.proposedJoiningDate"> · {{ 'recruitment.selection.joining' | translate }} {{ r.proposedJoiningDate | localizedDate: 'dd/MM/yyyy' }}</ng-container></div>
              </div>
              <div class="ess-actions">
                <button mat-stroked-button *ngIf="r.canSubmit" (click)="recommend(null, r)"><mat-icon>edit</mat-icon>{{ 'actions.edit' | translate }}</button>
                <button mat-flat-button color="primary" *ngIf="r.canSubmit" (click)="submit(r)"><mat-icon>send</mat-icon>{{ 'recruitment.selection.submit' | translate }}</button>
                <button mat-flat-button color="primary" *ngIf="r.canCreateOffer" (click)="createOffer(r)"><mat-icon>description</mat-icon>{{ 'recruitment.offers.create' | translate }}</button>
                <a mat-stroked-button color="primary" *ngIf="r.offerId" [routerLink]="['/recruitment/offers', r.offerId]"><mat-icon>open_in_new</mat-icon>{{ 'recruitment.offers.open' | translate }}</a>
                <button mat-icon-button color="warn" *ngIf="r.canCancel" (click)="cancel(r)" [matTooltip]="'actions.cancel' | translate"><mat-icon>block</mat-icon></button>
              </div>
            </div>
            <p class="rec-pre m-t-8">{{ r.justification }}</p>
            <dl class="rec-kv two" *ngIf="r.hrRecommendation || r.hiringManagerRecommendation || r.backups.length">
              <ng-container *ngIf="r.hrRecommendation"><dt>{{ 'recruitment.selection.hrRecommendation' | translate }}</dt><dd class="rec-pre">{{ r.hrRecommendation }}</dd></ng-container>
              <ng-container *ngIf="r.hiringManagerRecommendation"><dt>{{ 'recruitment.selection.managerRecommendation' | translate }}</dt><dd class="rec-pre">{{ r.hiringManagerRecommendation }}</dd></ng-container>
              <ng-container *ngIf="r.backups.length"><dt>{{ 'recruitment.selection.backups' | translate }}</dt>
                <dd><span class="ess-chip" *ngFor="let x of r.backups">{{ x.rank }}. {{ x.candidateName }}</span></dd></ng-container>
            </dl>
            <app-rec-workflow-steps [steps]="r.workflowSteps" *ngIf="r.status !== 'Draft' && r.workflowSteps?.length"></app-rec-workflow-steps>
          </div>
        </mat-card-content>
      </mat-card>
    </ng-container>`,
})
export class SelectionBoardComponent extends BaseService implements OnInit {
  id = 0;
  b?: SelectionBoard;
  loading = false;

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog) {
    super(injector);
  }

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe((p) => { this.id = +(p.get('id') ?? 0); this.load(); });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.selectionBoard(this.id)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.b = res.data;
      else this.router.navigate(['/recruitment/openings', this.id]);
    });
  }

  /** Highest combined score (screening % and interview average on the same scale). */
  get bestId(): number | null {
    const scored = (this.b?.candidates ?? []).filter((c) => c.screeningScore != null && c.interviewAverage != null);
    if (scored.length < 2) return null;
    const v = (c: CandidateComparison) => {
      const parts = [c.screeningScore, c.interviewAverage != null ? (c.interviewAverage / 5) * 100 : null].filter((x) => x != null) as number[];
      return parts.reduce((s, x) => s + x, 0) / parts.length;
    };
    return scored.reduce((best, c) => (v(c) > v(best) ? c : best)).applicationId;
  }

  scoreTone(v: number | null | undefined, max: number): string {
    if (v == null) return 'text-muted';
    const p = (v / max) * 100;
    return p >= 70 ? 'text-success f-w-600' : p >= 50 ? 'text-warning f-w-600' : 'text-error f-w-600';
  }

  votes(c: CandidateComparison): { key: string; n: number; cls: string }[] {
    const cls: Record<string, string> = { StronglyRecommended: 'v-strong', Recommended: 'v-yes', Hold: 'v-hold', NotRecommended: 'v-no' };
    return Object.keys(cls).filter((k) => c.recommendations?.[k]).map((k) => ({ key: k, n: c.recommendations[k], cls: cls[k] }));
  }

  recommend(c: CandidateComparison | null, r?: HiringRecommendation): void {
    const app = c ?? this.b!.candidates.find((x) => x.applicationId === r?.applicationId);
    this.dialog.open(RecommendDialogComponent, { width: '760px', maxWidth: '96vw', data: { board: this.b, candidate: app, recommendation: r ?? null } })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  async submit(r: HiringRecommendation): Promise<void> {
    if (!(await this.alert.confirm('recruitment.selection.confirmSubmit', { name: r.candidateName }))) return;
    this.http.POST(RecruitmentController.submitRecommendation(r.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.selection.submitted')) this.load();
    });
  }

  cancel(r: HiringRecommendation): void {
    this.dialog.open(RecReasonDialogComponent, { width: '480px', maxWidth: '95vw', data: { titleKey: 'recruitment.selection.cancelTitle', danger: true } })
      .afterClosed().subscribe((x) => {
        if (!x) return;
        this.http.POST(RecruitmentController.cancelRecommendation(r.id), { reason: x.reason }).subscribe((res) => {
          if (this.alert.fromResponse(res, 'recruitment.selection.cancelled')) this.load();
        });
      });
  }

  createOffer(r: HiringRecommendation): void {
    this.http.POST(RecruitmentController.createOffer, { recommendationId: r.id }).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.offers.created')) this.router.navigate(['/recruitment/offers', res.data?.id ?? res.data]);
    });
  }
}

export interface RecommendDialogData { board: SelectionBoard; candidate?: CandidateComparison; recommendation: HiringRecommendation | null; }

@Component({
  selector: 'app-rec-recommend-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'recruitment.selection.recommendTitle' | translate: { name: data.candidate?.candidateName || data.recommendation?.candidateName } }}</h2>
    <mat-dialog-content>
      <div class="ess-note m-b-12"><mat-icon>account_tree</mat-icon>{{ 'recruitment.selection.workflowNote' | translate }}</div>
      <div class="ess-form-grid">
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.selection.proposedSalary' | translate }}</mat-label>
          <input matInput type="number" min="0" [(ngModel)]="m.proposedSalary" />
          <mat-hint *ngIf="data.board.salaryTo" [class.text-error]="above">{{ (above ? 'recruitment.selection.aboveRangeHint' : 'recruitment.selection.rangeHint') | translate: { from: data.board.salaryFrom || 0, to: data.board.salaryTo } }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.selection.joining' | translate }}</mat-label>
          <input matInput [matDatepicker]="dp" [(ngModel)]="joining" [min]="today" />
          <mat-datepicker-toggle matSuffix [for]="dp"></mat-datepicker-toggle><mat-datepicker #dp></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all">
          <mat-label>{{ 'recruitment.selection.justification' | translate }}</mat-label>
          <textarea matInput rows="3" maxlength="3000" [(ngModel)]="m.justification" required></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.selection.hrRecommendation' | translate }}</mat-label>
          <textarea matInput rows="2" maxlength="2000" [(ngModel)]="m.hrRecommendation"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.selection.managerRecommendation' | translate }}</mat-label>
          <textarea matInput rows="2" maxlength="2000" [(ngModel)]="m.hiringManagerRecommendation"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline" class="ess-span-all" *ngIf="others.length">
          <mat-label>{{ 'recruitment.selection.backups' | translate }}</mat-label>
          <mat-select multiple [(ngModel)]="m.backupApplicationIds">
            <mat-option *ngFor="let c of others" [value]="c.applicationId">{{ c.candidateName }}
              <small class="text-muted" *ngIf="c.screeningScore != null"> · {{ c.screeningScore | number: '1.0-0' }}</small></mat-option>
          </mat-select>
          <mat-hint>{{ 'recruitment.selection.backupsHint' | translate }}</mat-hint>
        </mat-form-field>
      </div>
      <div class="ess-note error m-t-12" *ngIf="errors.length"><mat-icon>error</mat-icon><ul><li *ngFor="let e of errors">{{ e | translate }}</li></ul></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-stroked-button [disabled]="saving || !m.justification.trim()" (click)="save(false)">{{ 'recruitment.common.saveDraft' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="saving || !m.justification.trim()" (click)="save(true)"><mat-icon>send</mat-icon>{{ 'recruitment.selection.saveSubmit' | translate }}</button>
    </mat-dialog-actions>`,
})
export class RecommendDialogComponent {
  today = new Date();
  joining: Date | null;
  saving = false;
  errors: string[] = [];
  m: { id: number; applicationId: number; backupApplicationIds: number[]; justification: string; hrRecommendation?: string; hiringManagerRecommendation?: string; proposedSalary?: number | null };

  constructor(@Inject(MAT_DIALOG_DATA) public data: RecommendDialogData, private ref: MatDialogRef<RecommendDialogComponent>, private http: HttpService, private alert: AlertService) {
    const r = data.recommendation;
    this.m = {
      id: r?.id ?? 0, applicationId: r?.applicationId ?? data.candidate!.applicationId,
      backupApplicationIds: r ? r.backups.sort((a, b) => a.rank - b.rank).map((x) => x.applicationId) : [],
      justification: r?.justification ?? '', hrRecommendation: r?.hrRecommendation, hiringManagerRecommendation: r?.hiringManagerRecommendation,
      proposedSalary: r?.proposedSalary ?? data.candidate?.expectedSalary ?? null,
    };
    this.joining = r?.proposedJoiningDate ? new Date(r.proposedJoiningDate) : data.candidate?.availabilityDate ? new Date(data.candidate.availabilityDate) : null;
  }

  get others(): CandidateComparison[] {
    return this.data.board.candidates.filter((c) => c.applicationId !== this.m.applicationId && !['Rejected', 'Withdrawn'].includes(c.stage));
  }
  get above(): boolean { return !!this.data.board.salaryTo && (+(this.m.proposedSalary ?? 0)) > this.data.board.salaryTo; }

  save(submit: boolean): void {
    this.errors = [];
    this.saving = true;
    const body = { ...this.m, proposedSalary: this.m.proposedSalary != null && (this.m.proposedSalary as any) !== '' ? +this.m.proposedSalary : null, proposedJoiningDate: apiDate(this.joining), submit };
    this.http.POST(RecruitmentController.saveRecommendation, body).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) { this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])]; return; }
      this.alert.success(submit ? 'recruitment.selection.submitted' : 'shared.savedSuccessfully');
      this.ref.close(true);
    });
  }
}
