import { Component, Inject, Input, OnChanges, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { AiController } from 'src/base/APIs/AiController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import {
  AiJobDescription, AiManagerSummary, AiOpeningScreenings, AiOutput, AiQuestion, AiScreening, AiStatus, AiUsage, FOCUSES, aiErrorCode, recTone, scoreTone,
} from './ai.models';

/** shared behaviour of the AI screens: status, language, error messages */
abstract class AiBase {
  status: AiStatus | null = null;
  readonly recTone = recTone;
  readonly scoreTone = scoreTone;

  constructor(protected http: HttpService, protected alert: AlertService, protected tr: TranslateService) {}

  get lang(): string {
    return this.tr.currentLang === 'en' ? 'en' : 'ar';
  }

  loadStatus(then?: () => void): void {
    this.http.GET(AiController.status).subscribe((res) => {
      if (res?.isSuccess) this.status = res.data;
      then?.();
    });
  }

  /** shows the error of a failed AI call; true when it succeeded */
  ok(res: any, successKey?: string): boolean {
    if (res?.isSuccess) {
      if (successKey) this.alert.success(successKey);
      return true;
    }
    const code = aiErrorCode(res);
    if (code) this.alert.error(`recruitment.ai.err.${code}`);
    else this.alert.fromResponse(res);
    return false;
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text).then(
      () => this.alert.success('recruitment.ai.copied'),
      () => undefined,
    );
  }
}

/** "not set up" notice of the AI screens */
@Component({
  selector: 'app-rec-ai-notice',
  template: `
    <div class="ess-note warning" *ngIf="status && !status.ready">
      <mat-icon>smart_toy</mat-icon>
      <div>
        <div>{{ 'recruitment.ai.notReady' | translate }}</div>
        <div class="ai-small" *ngIf="status.problems.length">{{ problems() }}</div>
        <a *ngIf="status.canManage" routerLink="/settings/company" class="ai-link">{{ 'recruitment.ai.openSettings' | translate }}</a>
        <span *ngIf="!status.canManage" class="ai-small">{{ 'recruitment.ai.askHr' | translate }}</span>
      </div>
    </div>
  `,
  styleUrls: ['./ai.scss'],
})
export class RecAiNoticeComponent {
  @Input() status: AiStatus | null = null;

  constructor(private tr: TranslateService) {}

  problems(): string {
    return (this.status?.problems ?? []).map((p) => this.tr.instant('recruitment.ai.problem.' + p)).join(' · ');
  }
}

// ======================================================================= application tab

/**
 * "AI assistant" tab of an application: the AI screening (score, requirements with evidence, strengths, gaps, points to
 * verify), interview questions for this candidate and a summary for the hiring manager.
 */
@Component({
  selector: 'app-rec-ai-panel',
  template: `
    <app-rec-ai-notice [status]="status"></app-rec-ai-notice>
    <div class="ess-note"><mat-icon>info</mat-icon><span>{{ 'recruitment.ai.adviceOnly' | translate }}</span></div>

    <!-- screening -->
    <section class="ai-section">
      <div class="ai-head">
        <div class="ess-card-title"><mat-icon>fact_check</mat-icon>{{ 'recruitment.ai.screening' | translate }}</div>
        <span class="spacer"></span>
        <button mat-flat-button color="primary" *ngIf="canManage" [disabled]="busy === 'screen' || !status?.ready" (click)="screen()">
          <mat-icon>auto_awesome</mat-icon>{{ (s?.status === 'Done' ? 'recruitment.ai.rescreen' : 'recruitment.ai.screenNow') | translate }}
        </button>
      </div>
      <mat-progress-bar mode="indeterminate" *ngIf="busy === 'screen'"></mat-progress-bar>
      <div class="ai-muted" *ngIf="busy === 'screen'">{{ 'recruitment.ai.screening_wait' | translate }}</div>
      <ng-container *ngIf="s && s.status === 'Done'; else noScreen">
        <div class="ai-score-row">
          <div class="ai-ring" [ngClass]="scoreTone(s.score)" [style.background]="ring(s.score)">
            <span>{{ s.score }}</span>
          </div>
          <div class="ai-score-text">
            <span class="ai-pill" [ngClass]="recTone(s.recommendation)">{{ 'recruitment.ai.rec.' + s.recommendation | translate }}</span>
            <p class="ai-summary">{{ s.summary }}</p>
            <div class="ai-muted">
              {{ s.screenedAt | date: 'yyyy-MM-dd HH:mm' }} · {{ s.screenedByName }} · {{ s.model }}
              · {{ (s.usedCv ? 'recruitment.ai.usedCv' : 'recruitment.ai.noCv') | translate }}
              <ng-container *ngIf="s.humanScore != null"> · {{ 'recruitment.ai.humanScore' | translate }}: {{ s.humanScore | number: '1.0-0' }}</ng-container>
            </div>
          </div>
        </div>
        <ng-container *ngIf="s.details as d">
          <table class="ai-req" *ngIf="d.requirements.length">
            <thead><tr><th>{{ 'recruitment.ai.requirement' | translate }}</th><th>{{ 'recruitment.ai.met' | translate }}</th><th>{{ 'recruitment.ai.evidence' | translate }}</th></tr></thead>
            <tbody>
              <tr *ngFor="let r of d.requirements">
                <td>{{ r.requirement }}</td>
                <td><span class="ai-met" [ngClass]="'m-' + r.met"><mat-icon>{{ metIcon(r.met) }}</mat-icon>{{ 'recruitment.ai.metV.' + r.met | translate }}</span></td>
                <td class="ai-muted">{{ r.evidence || '—' }}</td>
              </tr>
            </tbody>
          </table>
          <div class="ai-cols">
            <div *ngIf="d.strengths.length">
              <div class="ai-sub ok"><mat-icon>thumb_up</mat-icon>{{ 'recruitment.ai.strengths' | translate }}</div>
              <ul><li *ngFor="let x of d.strengths">{{ x }}</li></ul>
            </div>
            <div *ngIf="d.gaps.length">
              <div class="ai-sub bad"><mat-icon>report</mat-icon>{{ 'recruitment.ai.gaps' | translate }}</div>
              <ul><li *ngFor="let x of d.gaps">{{ x }}</li></ul>
            </div>
            <div *ngIf="d.toVerify.length">
              <div class="ai-sub info"><mat-icon>help</mat-icon>{{ 'recruitment.ai.toVerify' | translate }}</div>
              <ul><li *ngFor="let x of d.toVerify">{{ x }}</li></ul>
            </div>
          </div>
          <div class="ai-profile">
            <span *ngIf="d.profile.currentTitle"><b>{{ 'recruitment.ai.currentTitle' | translate }}:</b> {{ d.profile.currentTitle }}</span>
            <span *ngIf="d.profile.totalYears != null"><b>{{ 'recruitment.ai.years' | translate }}:</b> {{ d.profile.totalYears }}</span>
            <span *ngIf="d.profile.education"><b>{{ 'recruitment.ai.education' | translate }}:</b> {{ d.profile.education }}</span>
          </div>
          <div class="ai-chips" *ngIf="d.profile.skills.length">
            <span class="ess-chip" *ngFor="let x of d.profile.skills">{{ x }}</span>
            <span class="ess-chip muted" *ngFor="let x of d.profile.languages">{{ x }}</span>
            <span class="ess-chip warning" *ngFor="let x of d.profile.certifications">{{ x }}</span>
          </div>
        </ng-container>
      </ng-container>
      <ng-template #noScreen>
        <div class="ess-note error" *ngIf="s?.status === 'Failed'"><mat-icon>error</mat-icon><span>{{ 'recruitment.ai.lastFailed' | translate }} {{ s?.error }}</span></div>
        <div class="ai-empty" *ngIf="busy !== 'screen' && s?.status !== 'Failed'">{{ 'recruitment.ai.notScreened' | translate }}</div>
      </ng-template>
    </section>

    <!-- interview questions -->
    <section class="ai-section">
      <div class="ai-head">
        <div class="ess-card-title"><mat-icon>quiz</mat-icon>{{ 'recruitment.ai.questions' | translate }}</div>
      </div>
      <div class="ai-form">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="ai-f-sm">
          <mat-label>{{ 'recruitment.ai.count' | translate }}</mat-label>
          <mat-select [(ngModel)]="count">
            <mat-option *ngFor="let n of [5, 8, 10, 12, 15]" [value]="n">{{ n }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="ai-f-lg">
          <mat-label>{{ 'recruitment.ai.focus' | translate }}</mat-label>
          <mat-select [(ngModel)]="focus" multiple>
            <mat-option *ngFor="let f of focuses" [value]="f">{{ 'recruitment.ai.focusV.' + f | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <button mat-stroked-button color="primary" [disabled]="busy === 'questions' || !status?.ready" (click)="questions()">
          <mat-icon>auto_awesome</mat-icon>{{ 'recruitment.ai.generate' | translate }}
        </button>
      </div>
      <mat-progress-bar mode="indeterminate" *ngIf="busy === 'questions'"></mat-progress-bar>
      <ng-container *ngIf="q">
        <div class="ai-meta">
          <span class="ai-muted">{{ q.createdAt | date: 'yyyy-MM-dd HH:mm' }} · {{ q.createdByName }}</span>
          <span class="spacer"></span>
          <button mat-button (click)="copy(questionsText())"><mat-icon>content_copy</mat-icon>{{ 'recruitment.ai.copy' | translate }}</button>
        </div>
        <ol class="ai-questions">
          <li *ngFor="let x of q.content.questions">
            <div><span class="ess-chip muted">{{ 'recruitment.ai.focusV.' + x.category | translate }}</span><b>{{ x.question }}</b></div>
            <div class="ai-muted" *ngIf="x.purpose">{{ 'recruitment.ai.purpose' | translate }}: {{ x.purpose }}</div>
            <div class="ai-good" *ngIf="x.goodAnswer"><mat-icon>check</mat-icon>{{ x.goodAnswer }}</div>
            <div class="ai-muted" *ngIf="x.followUp">↳ {{ x.followUp }}</div>
          </li>
        </ol>
      </ng-container>
    </section>

    <!-- manager summary -->
    <section class="ai-section">
      <div class="ai-head">
        <div class="ess-card-title"><mat-icon>summarize</mat-icon>{{ 'recruitment.ai.summary' | translate }}</div>
        <span class="spacer"></span>
        <button mat-stroked-button color="primary" [disabled]="busy === 'summary' || !status?.ready" (click)="summary()">
          <mat-icon>auto_awesome</mat-icon>{{ (m ? 'recruitment.ai.regenerate' : 'recruitment.ai.generate') | translate }}
        </button>
      </div>
      <mat-progress-bar mode="indeterminate" *ngIf="busy === 'summary'"></mat-progress-bar>
      <ng-container *ngIf="m as sm; else noSum">
        <div class="ai-meta">
          <span class="ai-muted">{{ sm.createdAt | date: 'yyyy-MM-dd HH:mm' }} · {{ sm.createdByName }}</span>
          <span class="spacer"></span>
          <button mat-button (click)="copy(summaryText())"><mat-icon>content_copy</mat-icon>{{ 'recruitment.ai.copy' | translate }}</button>
        </div>
        <p class="ai-headline">{{ sm.content.headline }}</p>
        <p>{{ sm.content.fit }}</p>
        <div class="ai-cols">
          <div *ngIf="sm.content.strengths.length">
            <div class="ai-sub ok"><mat-icon>thumb_up</mat-icon>{{ 'recruitment.ai.strengths' | translate }}</div>
            <ul><li *ngFor="let x of sm.content.strengths">{{ x }}</li></ul>
          </div>
          <div *ngIf="sm.content.concerns.length">
            <div class="ai-sub bad"><mat-icon>report</mat-icon>{{ 'recruitment.ai.concerns' | translate }}</div>
            <ul><li *ngFor="let x of sm.content.concerns">{{ x }}</li></ul>
          </div>
          <div *ngIf="sm.content.interviewInsights.length">
            <div class="ai-sub info"><mat-icon>record_voice_over</mat-icon>{{ 'recruitment.ai.insights' | translate }}</div>
            <ul><li *ngFor="let x of sm.content.interviewInsights">{{ x }}</li></ul>
          </div>
        </div>
        <div class="ess-note" *ngIf="sm.content.suggestedNextStep"><mat-icon>arrow_forward</mat-icon><span>{{ sm.content.suggestedNextStep }}</span></div>
      </ng-container>
      <ng-template #noSum><div class="ai-empty" *ngIf="busy !== 'summary'">{{ 'recruitment.ai.summaryHint' | translate }}</div></ng-template>
    </section>
  `,
  styleUrls: ['./ai.scss'],
})
export class RecAiPanelComponent extends AiBase implements OnChanges {
  @Input() applicationId = 0;
  @Input() canManage = false;
  s: AiScreening | null = null;
  q: AiOutput<{ questions: AiQuestion[] }> | null = null;
  m: AiOutput<AiManagerSummary> | null = null;
  busy: '' | 'screen' | 'questions' | 'summary' = '';
  count = 8;
  focus: string[] = ['Technical', 'Behavioral', 'Situational'];
  readonly focuses = FOCUSES;

  constructor(http: HttpService, alert: AlertService, tr: TranslateService) {
    super(http, alert, tr);
  }

  ngOnChanges(): void {
    if (!this.applicationId) return;
    this.loadStatus();
    this.http.GET(AiController.applicationScreening, [{ key: 'applicationId', value: this.applicationId }]).subscribe((res) => {
      if (res?.isSuccess) this.s = res.data;
    });
    this.http.GET(AiController.outputs, [{ key: 'applicationId', value: this.applicationId }]).subscribe((res) => {
      const list: AiOutput[] = res?.isSuccess ? res.data : [];
      this.q = list.find((o) => o.feature === 'InterviewQuestions') ?? null;
      this.m = list.find((o) => o.feature === 'ManagerSummary') ?? null;
    });
  }

  /** score ring: a conic gradient filled to the score */
  ring(score: number): string {
    const color = { ok: 'var(--brand-success)', info: 'var(--brand-info)', warn: 'var(--brand-warning)', bad: 'var(--brand-danger)' }[scoreTone(score)];
    return `conic-gradient(${color} ${score * 3.6}deg, color-mix(in srgb, var(--brand-text-muted) 15%, transparent) 0)`;
  }

  metIcon(m: string): string {
    return m === 'Yes' ? 'check_circle' : m === 'Partly' ? 'adjust' : m === 'No' ? 'cancel' : 'help_outline';
  }

  screen(): void {
    this.busy = 'screen';
    this.http.POST(AiController.screen, { applicationId: this.applicationId, language: this.lang }).subscribe((res) => {
      this.busy = '';
      if (this.ok(res)) this.s = res.data;
      else this.ngOnChanges();
    });
  }

  questions(): void {
    this.busy = 'questions';
    this.http.POST(AiController.interviewQuestions, { applicationId: this.applicationId, count: this.count, focus: this.focus, language: this.lang }).subscribe((res) => {
      this.busy = '';
      if (this.ok(res)) this.q = res.data;
    });
  }

  summary(): void {
    this.busy = 'summary';
    this.http.POST(AiController.managerSummary, { applicationId: this.applicationId, language: this.lang }).subscribe((res) => {
      this.busy = '';
      if (this.ok(res)) this.m = res.data;
    });
  }

  questionsText(): string {
    return (this.q?.content.questions ?? []).map((x, i) => `${i + 1}. ${x.question}${x.goodAnswer ? '\n   ✓ ' + x.goodAnswer : ''}`).join('\n');
  }

  summaryText(): string {
    const c = this.m?.content;
    if (!c) return '';
    const list = (title: string, items: string[]) => (items.length ? `\n${title}:\n- ${items.join('\n- ')}` : '');
    return `${c.headline}\n\n${c.fit}` + list(this.tr.instant('recruitment.ai.strengths'), c.strengths) +
      list(this.tr.instant('recruitment.ai.concerns'), c.concerns) + list(this.tr.instant('recruitment.ai.insights'), c.interviewInsights) +
      (c.suggestedNextStep ? `\n\n${c.suggestedNextStep}` : '');
  }
}

// ======================================================================= ranking of an opening

/** /recruitment/openings/:id/ai — applications ranked by the AI screening, with screening of one or all. */
@Component({
  selector: 'app-rec-ai-ranking',
  template: `
    <a class="ess-back-link" [routerLink]="['/recruitment/openings', openingId]"><mat-icon>arrow_back</mat-icon>{{ 'recruitment.ai.backToOpening' | translate }}</a>
    <div class="ess-page-header">
      <div>
        <h2 class="ess-page-title"><mat-icon class="ai-title-icon">auto_awesome</mat-icon>{{ 'recruitment.ai.ranking' | translate }}<ng-container *ngIf="d"> · {{ d.openingTitle }}</ng-container></h2>
        <div class="ess-page-subtitle" *ngIf="d">{{ 'recruitment.ai.screenedOf' | translate: { n: d.screened, total: d.applications } }}</div>
      </div>
      <div class="ess-page-actions" *ngIf="d?.canManage">
        <button mat-flat-button color="primary" [disabled]="!status?.ready || queuing" (click)="screenAll(true)"><mat-icon>auto_awesome</mat-icon>{{ 'recruitment.ai.screenNew' | translate }}</button>
        <button mat-stroked-button [disabled]="!status?.ready || queuing" (click)="screenAll(false)"><mat-icon>refresh</mat-icon>{{ 'recruitment.ai.screenAll' | translate }}</button>
      </div>
    </div>
    <app-rec-ai-notice [status]="status"></app-rec-ai-notice>
    <div class="ess-note"><mat-icon>info</mat-icon><span>{{ 'recruitment.ai.rankingNote' | translate }}</span></div>
    <mat-card class="cardWithShadow theme-card ess-card">
      <mat-card-content>
        <div class="ai-form">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="ai-f-lg">
            <mat-label>{{ 'recruitment.ai.search' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="ai-f-md">
            <mat-label>{{ 'recruitment.ai.recommendation' | translate }}</mat-label>
            <mat-select [(ngModel)]="rec">
              <mat-option value="">{{ 'recruitment.ai.all' | translate }}</mat-option>
              <mat-option *ngFor="let r of recs" [value]="r">{{ 'recruitment.ai.rec.' + r | translate }}</mat-option>
              <mat-option value="None">{{ 'recruitment.ai.notScreenedShort' | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <span class="spacer"></span>
          <button mat-button (click)="load()"><mat-icon>refresh</mat-icon>{{ 'recruitment.ai.refresh' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="ai-table-wrap" *ngIf="shown.length; else none">
          <table class="ai-rank">
            <thead>
              <tr>
                <th>#</th><th>{{ 'recruitment.ai.candidate' | translate }}</th><th>{{ 'recruitment.ai.score' | translate }}</th>
                <th>{{ 'recruitment.ai.recommendation' | translate }}</th><th>{{ 'recruitment.ai.summaryCol' | translate }}</th>
                <th>{{ 'recruitment.ai.stage' | translate }}</th><th>{{ 'recruitment.ai.humanScoreShort' | translate }}</th><th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let x of shown; let i = index">
                <td class="ai-muted">{{ x.status === 'Done' ? i + 1 : '—' }}</td>
                <td>
                  <a [routerLink]="['/recruitment/applications', x.applicationId]" [queryParams]="{ tab: 'ai' }"><b>{{ x.candidateName }}</b></a>
                  <div class="ai-muted">{{ x.currentTitle || x.applicationNumber }}</div>
                </td>
                <td>
                  <div class="ai-bar" *ngIf="x.status === 'Done'; else failed">
                    <span class="track"><span class="fill" [ngClass]="scoreTone(x.score)" [style.width.%]="x.score"></span></span><b>{{ x.score }}</b>
                  </div>
                  <ng-template #failed>
                    <span class="ai-pill bad" *ngIf="x.status === 'Failed'" [title]="x.error || ''">{{ 'recruitment.ai.failed' | translate }}</span>
                    <span class="ai-muted" *ngIf="x.status === 'None'">—</span>
                  </ng-template>
                </td>
                <td><span class="ai-pill" *ngIf="x.recommendation" [ngClass]="recTone(x.recommendation)">{{ 'recruitment.ai.rec.' + x.recommendation | translate }}</span></td>
                <td class="ai-sum-cell">{{ x.summary }}</td>
                <td><span class="ess-chip muted">{{ 'recruitment.stages.' + x.stage | translate }}</span></td>
                <td>{{ x.humanScore != null ? (x.humanScore | number: '1.0-0') : '—' }}</td>
                <td>
                  <button mat-icon-button *ngIf="d?.canManage" [disabled]="!status?.ready || busyId === x.applicationId" (click)="screenOne(x)"
                    [matTooltip]="(x.status === 'Done' ? 'recruitment.ai.rescreen' : 'recruitment.ai.screenNow') | translate">
                    <mat-icon>{{ busyId === x.applicationId ? 'hourglass_top' : 'auto_awesome' }}</mat-icon>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #none><div class="ai-empty" *ngIf="!loading">{{ 'recruitment.ai.noApplications' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./ai.scss'],
})
export class RecAiRankingComponent extends AiBase implements OnInit {
  openingId = 0;
  d: AiOpeningScreenings | null = null;
  loading = false;
  queuing = false;
  busyId = 0;
  search = '';
  rec = '';
  readonly recs = ['StrongMatch', 'Match', 'Partial', 'NoMatch'];

  constructor(http: HttpService, alert: AlertService, tr: TranslateService, private route: ActivatedRoute) {
    super(http, alert, tr);
  }

  ngOnInit(): void {
    this.openingId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadStatus();
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(AiController.openingScreenings, [{ key: 'openingId', value: this.openingId }]).subscribe((res) => {
      this.loading = false;
      if (this.ok(res)) this.d = res.data;
    });
  }

  get shown(): AiScreening[] {
    const s = this.search.trim().toLowerCase();
    return (this.d?.items ?? []).filter(
      (x) =>
        (!s || x.candidateName.toLowerCase().includes(s) || (x.currentTitle ?? '').toLowerCase().includes(s)) &&
        (!this.rec || (this.rec === 'None' ? x.status !== 'Done' : x.recommendation === this.rec)),
    );
  }

  async screenAll(onlyNew: boolean): Promise<void> {
    const key = onlyNew ? 'recruitment.ai.confirmScreenNew' : 'recruitment.ai.confirmScreenAll';
    if (!(await this.alert.confirm(key, {}, 'recruitment.ai.start'))) return;
    this.queuing = true;
    this.http.POST(AiController.screenOpening, { openingId: this.openingId, language: this.lang, onlyNew }).subscribe((res) => {
      this.queuing = false;
      if (this.ok(res)) this.alert.success('recruitment.ai.queued', { n: res.data });
    });
  }

  screenOne(x: AiScreening): void {
    this.busyId = x.applicationId;
    this.http.POST(AiController.screen, { applicationId: x.applicationId, language: this.lang }).subscribe((res) => {
      this.busyId = 0;
      if (this.ok(res)) this.load();
    });
  }
}

// ======================================================================= job description writer

export interface JdDialogData {
  openingId?: number; title?: string; department?: string; employmentType?: string; location?: string; minExperienceYears?: number; canApply?: boolean;
}

/** Writes a job description with AI (from the opening details); the result can be copied or applied to the opening. */
@Component({
  selector: 'app-rec-ai-jd-dialog',
  template: `
    <h2 mat-dialog-title><mat-icon class="ai-title-icon">auto_awesome</mat-icon>{{ 'recruitment.ai.jdTitle' | translate }}</h2>
    <mat-dialog-content>
      <app-rec-ai-notice [status]="status"></app-rec-ai-notice>
      <div class="ai-grid2">
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.ai.jobTitle' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.title" maxlength="200" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.ai.level' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.level">
            <mat-option value="">—</mat-option>
            <mat-option *ngFor="let l of levels" [value]="l">{{ 'recruitment.ai.levelV.' + l | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.ai.department' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.department" maxlength="200" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'recruitment.ai.minYears' | translate }}</mat-label>
          <input matInput type="number" min="0" max="40" [(ngModel)]="v.minExperienceYears" dir="ltr" />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'recruitment.ai.keyPoints' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="v.keyPoints" maxlength="3000" [placeholder]="'recruitment.ai.keyPointsHint' | translate"></textarea>
      </mat-form-field>
      <div class="ai-form">
        <mat-button-toggle-group [(ngModel)]="v.language">
          <mat-button-toggle value="ar">العربية</mat-button-toggle>
          <mat-button-toggle value="en">English</mat-button-toggle>
        </mat-button-toggle-group>
        <span class="spacer"></span>
        <button mat-flat-button color="primary" [disabled]="busy || !v.title.trim() || !status?.ready" (click)="generate()">
          <mat-icon>auto_awesome</mat-icon>{{ (out ? 'recruitment.ai.regenerate' : 'recruitment.ai.generate') | translate }}
        </button>
      </div>
      <mat-progress-bar mode="indeterminate" *ngIf="busy"></mat-progress-bar>
      <div class="ai-jd" *ngIf="out?.content as jd" [attr.dir]="out?.language === 'en' ? 'ltr' : 'rtl'">
        <h3>{{ jd.title }}</h3>
        <p>{{ jd.summary }}</p>
        <ng-container *ngFor="let sec of sections(jd)">
          <h4 *ngIf="sec.items.length">{{ sec.label | translate }}</h4>
          <ul *ngIf="sec.items.length"><li *ngFor="let x of sec.items">{{ x }}</li></ul>
        </ng-container>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button>
      <button mat-stroked-button *ngIf="out" (click)="copyJd()">
        <mat-icon>content_copy</mat-icon>{{ 'recruitment.ai.copy' | translate }}
      </button>
      <button mat-flat-button color="primary" *ngIf="out && data.openingId && data.canApply" [disabled]="busy" (click)="apply()">
        <mat-icon>done_all</mat-icon>{{ 'recruitment.ai.applyToOpening' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./ai.scss'],
})
export class RecAiJdDialogComponent extends AiBase implements OnInit {
  v = { title: '', level: '', department: '', employmentType: '', location: '', minExperienceYears: null as number | null, keyPoints: '', language: 'ar' };
  out: AiOutput<AiJobDescription> | null = null;
  busy = false;
  readonly levels = ['Entry', 'Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Director'];

  constructor(
    http: HttpService,
    alert: AlertService,
    tr: TranslateService,
    public ref: MatDialogRef<RecAiJdDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: JdDialogData,
  ) {
    super(http, alert, tr);
    this.v = {
      ...this.v, title: data?.title ?? '', department: data?.department ?? '', employmentType: data?.employmentType ?? '', location: data?.location ?? '',
      minExperienceYears: data?.minExperienceYears ?? null, language: this.lang,
    };
  }

  ngOnInit(): void {
    this.loadStatus();
  }

  sections(jd: AiJobDescription): { label: string; items: string[] }[] {
    return [
      { label: 'recruitment.ai.responsibilities', items: jd.responsibilities },
      { label: 'recruitment.ai.requirements', items: jd.requirements },
      { label: 'recruitment.ai.preferred', items: jd.preferred },
      { label: 'recruitment.ai.benefits', items: jd.benefits },
    ];
  }

  copyJd(): void {
    if (this.out) this.copy(`${this.out.content.descriptionText}\n\n${this.out.content.requirementsText}`);
  }

  generate(): void {
    this.busy = true;
    this.http.POST(AiController.jobDescription, { ...this.v, openingId: this.data?.openingId ?? null }).subscribe((res) => {
      this.busy = false;
      if (this.ok(res)) this.out = res.data;
    });
  }

  async apply(): Promise<void> {
    if (!this.out || !this.data.openingId) return;
    if (!(await this.alert.confirm('recruitment.ai.confirmApply', {}, 'recruitment.ai.applyToOpening'))) return;
    this.busy = true;
    this.http.POST(AiController.applyJobDescription, { outputId: this.out.id, openingId: this.data.openingId }).subscribe((res) => {
      this.busy = false;
      if (this.ok(res, 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

// ======================================================================= setup and usage (HR)

/** /recruitment/setup/ai — AI assistant status, connection test and usage of the month. */
@Component({
  selector: 'app-rec-ai-setup',
  template: `
    <div class="ess-page-header">
      <div>
        <h2 class="ess-page-title"><mat-icon class="ai-title-icon">smart_toy</mat-icon>{{ 'recruitment.ai.setupTitle' | translate }}</h2>
        <div class="ess-page-subtitle">{{ 'recruitment.ai.setupSubtitle' | translate }}</div>
      </div>
      <div class="ess-page-actions">
        <a mat-stroked-button routerLink="/settings/company"><mat-icon>settings</mat-icon>{{ 'recruitment.ai.openSettings' | translate }}</a>
        <button mat-flat-button color="primary" [disabled]="testing" (click)="test()"><mat-icon>network_check</mat-icon>{{ 'recruitment.ai.test' | translate }}</button>
      </div>
    </div>
    <app-rec-ai-notice [status]="status"></app-rec-ai-notice>
    <div class="ai-tiles" *ngIf="status">
      <div class="ai-tile" [ngClass]="status.ready ? 'ok' : 'bad'">
        <span class="v">{{ (status.ready ? 'recruitment.ai.ready' : 'recruitment.ai.notReadyShort') | translate }}</span>
        <span class="l">{{ status.provider }} · {{ status.model || '—' }}</span>
      </div>
      <div class="ai-tile">
        <span class="v">{{ status.usedThisMonth }}<small *ngIf="status.monthlyLimit"> / {{ status.monthlyLimit }}</small></span>
        <span class="l">{{ 'recruitment.ai.requestsMonth' | translate }}</span>
      </div>
      <div class="ai-tile" *ngIf="u">
        <span class="v" dir="ltr">{{ u.inputTokens + u.outputTokens | number }}</span>
        <span class="l">{{ 'recruitment.ai.tokensMonth' | translate }}</span>
      </div>
      <div class="ai-tile" [ngClass]="status.maskContacts ? 'ok' : 'warn'">
        <span class="v">{{ (status.maskContacts ? 'recruitment.ai.on' : 'recruitment.ai.off') | translate }}</span>
        <span class="l">{{ 'recruitment.ai.masking' | translate }}</span>
      </div>
    </div>
    <div class="ess-note"><mat-icon>privacy_tip</mat-icon><span>{{ 'recruitment.ai.privacy' | translate }}</span></div>
    <mat-card class="cardWithShadow theme-card ess-card" *ngIf="u">
      <mat-card-content>
        <div class="ess-card-title"><mat-icon>history</mat-icon>{{ 'recruitment.ai.recent' | translate }}</div>
        <div class="ai-table-wrap">
          <table class="ai-rank">
            <thead>
              <tr>
                <th>{{ 'recruitment.ai.when' | translate }}</th><th>{{ 'recruitment.ai.feature' | translate }}</th><th>{{ 'recruitment.ai.user' | translate }}</th>
                <th>{{ 'recruitment.ai.model' | translate }}</th><th>{{ 'recruitment.ai.tokens' | translate }}</th><th>{{ 'recruitment.ai.duration' | translate }}</th><th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of u.recent">
                <td>{{ r.at | date: 'yyyy-MM-dd HH:mm' }}</td>
                <td>{{ 'recruitment.ai.featureV.' + r.feature | translate }}</td>
                <td>{{ r.userName || '—' }}</td>
                <td class="ai-muted">{{ r.model }}</td>
                <td dir="ltr">{{ r.inputTokens + r.outputTokens | number }}</td>
                <td dir="ltr">{{ r.durationMs / 1000 | number: '1.1-1' }}s</td>
                <td><span class="ai-pill" [ngClass]="r.succeeded ? 'ok' : 'bad'" [title]="r.error || ''">{{ (r.succeeded ? 'recruitment.ai.success' : 'recruitment.ai.failed') | translate }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ai-empty" *ngIf="!u.recent.length">{{ 'recruitment.ai.noUsage' | translate }}</div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./ai.scss'],
})
export class RecAiSetupComponent extends AiBase implements OnInit {
  u: AiUsage | null = null;
  testing = false;

  constructor(http: HttpService, alert: AlertService, tr: TranslateService) {
    super(http, alert, tr);
  }

  ngOnInit(): void {
    this.loadStatus();
    this.http.GET(AiController.usage).subscribe((res) => {
      if (res?.isSuccess) this.u = res.data;
    });
  }

  test(): void {
    this.testing = true;
    this.http.POST(AiController.test).subscribe((res) => {
      this.testing = false;
      if (this.ok(res)) this.alert.success('recruitment.ai.testOk', { model: res.data.model, ms: res.data.ms });
      this.ngOnInit();
    });
  }
}

