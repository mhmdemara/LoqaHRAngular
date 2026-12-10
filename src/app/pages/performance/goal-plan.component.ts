import { Component, EventEmitter, Inject, Input, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfNoteDialogComponent } from './perf-shared.component';
import { Goal, GoalLevel, GoalMeasureType, GoalPlan, GoalStatus, MEASURES, listOf, withDetails, ymd } from './performance.models';

/**
 * One employee's goals for a cycle, with what the caller can do at this stage:
 * the employee writes and sends his goals, the manager approves or returns them, both update progress,
 * the manager records the mid-cycle review, and at the end the employee rates himself and the manager
 * rates every goal (the weighted ratings give the final score).
 */
@Component({
  selector: 'app-goal-plan',
  template: `
    <div class="perf-head">
      <div>
        <div class="who">{{ plan.employee.name }} <small class="muted-text">{{ plan.employee.code }}</small></div>
        <div class="muted-text small">
          {{ plan.cycleName }} · <app-perf-status [s]="plan.cycleStatus"></app-perf-status>
          <ng-container *ngIf="plan.managerName"> · {{ 'perf.manager' | translate }}: {{ plan.managerName }}</ng-container>
        </div>
      </div>
      <app-perf-status [s]="plan.status"></app-perf-status>
      <span class="spacer"></span>
      <div *ngIf="plan.finalScore != null" class="t-center">
        <div class="score-big" dir="ltr">{{ plan.finalScore | number: '1.0-1' }}%</div>
        <div class="muted-text small">{{ 'perf.finalScore' | translate }}</div>
      </div>
    </div>

    <div class="tiles compact">
      <div class="tile"><span class="v">{{ plan.goalsCount }}<small> / {{ plan.minGoals }}–{{ plan.maxGoals }}</small></span><span class="l">{{ 'perf.goals' | translate }}</span></div>
      <div class="tile" [class.t-danger]="plan.totalWeight !== 100" [class.t-success]="plan.totalWeight === 100">
        <span class="v" dir="ltr">{{ plan.totalWeight | number: '1.0-2' }}%</span><span class="l">{{ 'perf.totalWeight' | translate }}</span>
      </div>
      <div class="tile t-info"><span class="v" dir="ltr">{{ plan.overallProgress | number: '1.0-0' }}%</span><span class="l">{{ 'perf.overallProgress' | translate }}</span></div>
    </div>

    <div class="callout warn" *ngIf="plan.status === 'Returned' && plan.returnNote"><b>{{ 'perf.returnedNote' | translate }}</b>{{ plan.returnNote }}</div>
    <div class="callout" *ngIf="plan.midReviewNote"><b>{{ 'perf.midReview' | translate }} · {{ plan.midReviewAt | date: 'yyyy-MM-dd' }}</b>{{ plan.midReviewNote }}</div>
    <div class="callout ok" *ngIf="plan.managerSummary"><b>{{ 'perf.managerSummary' | translate }}</b>{{ plan.managerSummary }}</div>
    <div class="note" *ngIf="plan.canEditGoals && plan.totalWeight !== 100 && plan.goals.length">
      <mat-icon>info</mat-icon>{{ 'perf.weightsHint' | translate: { total: (plan.totalWeight | number: '1.0-2') } }}
    </div>

    <!-- actions of the plan -->
    <div class="g-actions m-b-12">
      <button mat-stroked-button type="button" *ngIf="plan.canEditGoals" (click)="editGoal(null)"><mat-icon>add</mat-icon>{{ 'perf.addGoal' | translate }}</button>
      <button mat-flat-button color="primary" type="button" *ngIf="plan.canSubmit" (click)="submit()"><mat-icon>send</mat-icon>{{ 'perf.submitPlan' | translate }}</button>
      <ng-container *ngIf="plan.canApprove">
        <button mat-flat-button color="primary" type="button" (click)="decide(true)"><mat-icon>check</mat-icon>{{ 'perf.approve' | translate }}</button>
        <button mat-stroked-button type="button" (click)="decide(false)"><mat-icon>undo</mat-icon>{{ 'perf.return' | translate }}</button>
      </ng-container>
      <button mat-stroked-button type="button" *ngIf="plan.canMidReview" (click)="midReview()"><mat-icon>rate_review</mat-icon>{{ 'perf.midReview' | translate }}</button>
      <button mat-flat-button color="primary" type="button" *ngIf="plan.canSelfRate" (click)="rate(true)"><mat-icon>star_half</mat-icon>{{ 'perf.selfRate' | translate }}</button>
      <button mat-flat-button color="primary" type="button" *ngIf="plan.canRate" (click)="rate(false)"><mat-icon>grade</mat-icon>{{ 'perf.rateGoals' | translate }}</button>
    </div>

    <div class="goal-list" *ngIf="plan.goals.length; else none">
      <div class="goal" *ngFor="let g of plan.goals" [class.cancelled]="g.status === 'Cancelled'" [class.done]="g.status === 'Completed'">
        <div class="g-top">
          <div class="g-title">{{ g.title }} <app-perf-status *ngIf="g.status !== 'Active'" [s]="g.status"></app-perf-status></div>
          <span class="g-weight" dir="ltr">{{ g.weight | number: '1.0-2' }}%</span>
          <app-perf-meter [value]="g.progress" style="flex: 0 1 200px"></app-perf-meter>
        </div>
        <div class="g-meta">
          <span>{{ ('perf.measure.' + g.measureType) | translate }}<ng-container *ngIf="g.targetValue != null">:
            <span dir="ltr">{{ g.currentValue ?? g.startValue ?? 0 | number: '1.0-2' }} → {{ g.targetValue | number: '1.0-2' }} {{ g.unit }}</span></ng-container></span>
          <span *ngIf="g.dueDate">{{ 'perf.due' | translate }}: {{ g.dueDate | date: 'yyyy-MM-dd' }}</span>
          <span *ngIf="g.parentGoalTitle"><mat-icon class="tiny-ic">link</mat-icon>{{ g.parentGoalTitle }}</span>
        </div>
        <div class="g-desc" *ngIf="g.description">{{ g.description }}</div>
        <div class="g-rate" *ngIf="g.selfRating || g.managerRating">
          <span *ngIf="g.selfRating">{{ 'perf.selfRating' | translate }}: <b dir="ltr">{{ g.selfRating }}/{{ plan.ratingScale }}</b><ng-container *ngIf="g.selfComment"> — {{ g.selfComment }}</ng-container></span>
          <span *ngIf="g.managerRating">{{ 'perf.managerRating' | translate }}: <b dir="ltr">{{ g.managerRating }}/{{ plan.ratingScale }}</b><ng-container *ngIf="g.managerComment"> — {{ g.managerComment }}</ng-container></span>
        </div>
        <div class="g-actions" *ngIf="plan.canEditGoals || (plan.canUpdateProgress && g.status !== 'Cancelled')">
          <button mat-stroked-button type="button" *ngIf="plan.canUpdateProgress && g.status === 'Active'" (click)="progress(g)">
            <mat-icon>trending_up</mat-icon>{{ 'perf.updateProgress' | translate }}
          </button>
          <button mat-button type="button" *ngIf="plan.canEditGoals" (click)="editGoal(g)"><mat-icon>edit</mat-icon>{{ 'actions.edit' | translate }}</button>
          <button mat-button color="warn" type="button" *ngIf="plan.canEditGoals && (plan.status === 'Draft' || plan.status === 'Returned')" (click)="remove(g)">
            <mat-icon>delete_outline</mat-icon>{{ 'actions.delete' | translate }}
          </button>
        </div>
        <div class="g-updates" *ngIf="g.updates.length">
          <div *ngFor="let u of g.updates.slice(0, 3)">
            {{ u.createdAt | date: 'yyyy-MM-dd' }} · {{ u.byName }} · <span dir="ltr">{{ u.progress }}%</span><ng-container *ngIf="u.note"> — {{ u.note }}</ng-container>
          </div>
        </div>
      </div>
    </div>
    <ng-template #none><div class="empty">{{ (plan.canEditGoals ? 'perf.noGoalsYet' : 'perf.noGoals') | translate }}</div></ng-template>
  `,
  styleUrls: ['./performance.scss'],
})
export class GoalPlanComponent {
  @Input({ required: true }) plan!: GoalPlan;
  @Output() changed = new EventEmitter<void>();

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  editGoal(goal: Goal | null): void {
    this.dialog
      .open(GoalDialogComponent, { data: { plan: this.plan, goal, level: 'Individual', cycleId: this.plan.cycleId } as GoalDialogData, width: '720px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((ok) => ok && this.changed.emit());
  }

  async remove(g: Goal): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmDeleteGoal', { name: g.title }, 'actions.delete', true))) return;
    this.http.POST(PerformanceController.deleteGoal, g.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.changed.emit());
  }

  async submit(): Promise<void> {
    if (!(await this.alert.confirm('perf.confirmSubmitPlan'))) return;
    this.http.POST(PerformanceController.submitPlan, this.plan.id).subscribe((r) => this.alert.fromResponse(withDetails(r), 'perf.planSent') && this.changed.emit());
  }

  decide(approve: boolean): void {
    const send = (note: string | null) =>
      this.http.POST(PerformanceController.decidePlan, { planId: this.plan.id, approve, note })
        .subscribe((r) => this.alert.fromResponse(r, approve ? 'perf.planApproved' : 'perf.planReturned') && this.changed.emit());
    if (approve) {
      send(null);
      return;
    }
    this.dialog
      .open(PerfNoteDialogComponent, { data: { title: 'perf.returnTitle', label: 'perf.returnNote', required: true, confirm: 'perf.return' }, width: '520px' })
      .afterClosed()
      .subscribe((note) => note && send(note));
  }

  midReview(): void {
    this.dialog
      .open(PerfNoteDialogComponent, {
        data: { title: 'perf.midReview', label: 'perf.midReviewNote', hint: 'perf.midReviewHint', required: true, value: this.plan.midReviewNote },
        width: '560px',
      })
      .afterClosed()
      .subscribe((note) => note && this.http.POST(PerformanceController.midReview, { planId: this.plan.id, note })
        .subscribe((r) => this.alert.fromResponse(r) && this.changed.emit()));
  }

  progress(goal: Goal): void {
    this.dialog
      .open(GoalProgressDialogComponent, { data: { goal, canCancel: !this.plan.isMine }, width: '520px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((ok) => ok && this.changed.emit());
  }

  rate(self: boolean): void {
    this.dialog
      .open(RatePlanDialogComponent, { data: { plan: this.plan, self }, width: '760px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((ok) => ok && this.changed.emit());
  }
}

// ---------------------------------------------------------------------- goal dialog

export interface GoalDialogData {
  cycleId: number;
  level: GoalLevel;
  goal: Goal | null;
  /** individual goals: the plan (employee, cycle rules) */
  plan?: GoalPlan;
  /** department goals: department codes to pick from */
  departments?: string[];
}

/** Add / edit a goal: individual (in a plan) or company / department (HR setup). */
@Component({
  selector: 'app-goal-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.goal ? 'perf.editGoal' : 'perf.addGoal') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="grid-2" *ngIf="data.level !== 'Individual'">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.level' | translate }}</mat-label>
          <mat-select [(ngModel)]="level" [disabled]="!!data.goal" (selectionChange)="loadParents()">
            <mat-option value="Company">{{ 'perf.goalLevel.Company' | translate }}</mat-option>
            <mat-option value="Department">{{ 'perf.goalLevel.Department' | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="level === 'Department'">
          <mat-label>{{ 'perf.department' | translate }}</mat-label>
          <input matInput [(ngModel)]="v.departmentCode" maxlength="50" [matAutocomplete]="deps" required (ngModelChange)="loadParents()" />
          <mat-autocomplete #deps="matAutocomplete">
            <mat-option *ngFor="let d of data.departments || []" [value]="d">{{ d }}</mat-option>
          </mat-autocomplete>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.goalTitle' | translate }}</mat-label>
        <input matInput [(ngModel)]="v.title" maxlength="250" required />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.description' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="v.description" maxlength="2000"></textarea>
      </mat-form-field>
      <div class="grid-4 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.measureType' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.measureType">
            <mat-option *ngFor="let m of measures" [value]="m">{{ ('perf.measure.' + m) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <ng-container *ngIf="v.measureType !== 'Milestone'">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'perf.startValue' | translate }}</mat-label>
            <input matInput type="number" [(ngModel)]="v.startValue" dir="ltr" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'perf.targetValue' | translate }}</mat-label>
            <input matInput type="number" [(ngModel)]="v.targetValue" dir="ltr" [required]="v.measureType !== 'Percent'" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'perf.unit' | translate }}</mat-label>
            <input matInput [(ngModel)]="v.unit" maxlength="30" />
          </mat-form-field>
        </ng-container>
      </div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="level === 'Individual'">
          <mat-label>{{ 'perf.weight' | translate }}</mat-label>
          <input matInput type="number" min="1" max="100" [(ngModel)]="v.weight" dir="ltr" required />
          <span matTextSuffix>%</span>
          <mat-hint>{{ 'perf.weightLeft' | translate: { n: weightLeft } }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.dueDate' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.dueDate" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="level !== 'Company'" class="span-2">
          <mat-label>{{ 'perf.alignTo' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.parentGoalId">
            <mat-option [value]="null">—</mat-option>
            <mat-option *ngFor="let p of parents" [value]="p.id">
              <small class="muted-text">{{ ('perf.goalLevel.' + p.level) | translate }}<ng-container *ngIf="p.departmentCode"> · {{ p.departmentCode }}</ng-container></small> {{ p.title }}
            </mat-option>
          </mat-select>
          <mat-hint>{{ 'perf.alignHint' | translate }}</mat-hint>
        </mat-form-field>
      </div>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
  styles: [`.span-2 { grid-column: 1 / -1; }`],
})
export class GoalDialogComponent {
  readonly measures = MEASURES;
  level: GoalLevel;
  v: any;
  parents: Goal[] = [];
  error = '';
  saving = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<GoalDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: GoalDialogData
  ) {
    const g = data.goal;
    this.level = g?.level ?? data.level ?? 'Individual';
    this.v = {
      title: g?.title ?? '',
      description: g?.description ?? '',
      measureType: (g?.measureType ?? 'Percent') as GoalMeasureType,
      startValue: g?.startValue ?? null,
      targetValue: g?.targetValue ?? (g ? null : 100),
      unit: g?.unit ?? '',
      weight: g?.weight ?? this.suggestedWeight(),
      dueDate: ymd(g?.dueDate),
      parentGoalId: g?.parentGoalId ?? null,
      departmentCode: g?.departmentCode ?? '',
    };
    this.loadParents();
  }

  /** what is left to 100 after the other active goals */
  get weightLeft(): number {
    const others = (this.data.plan?.goals ?? []).filter((x) => x.id !== this.data.goal?.id && x.status !== 'Cancelled').reduce((a, x) => a + x.weight, 0);
    return Math.max(0, 100 - others);
  }

  private suggestedWeight(): number | null {
    const left = this.weightLeft;
    return left > 0 ? left : null;
  }

  loadParents(): void {
    if (this.level === 'Company') {
      this.parents = [];
      return;
    }
    const dept = this.level === 'Individual' ? this.data.plan?.employee.departmentCode : this.v?.departmentCode;
    const params = [{ key: 'cycleId', value: this.data.cycleId }, ...(dept ? [{ key: 'departmentCode', value: dept }] : [])];
    this.http.GET(PerformanceController.orgGoals, params).subscribe((r) => {
      // individual → company or department goals; department → company goals
      this.parents = listOf<Goal>(r).filter((p) => p.id !== this.data.goal?.id && (this.level === 'Individual' || p.level === 'Company'));
    });
  }

  save(): void {
    this.error = '';
    if (!this.v.title?.trim()) this.error = 'perf.titleRequired';
    else if (this.level === 'Department' && !this.v.departmentCode?.trim()) this.error = 'perf.departmentRequired';
    else if (this.level === 'Individual' && !(+this.v.weight > 0 && +this.v.weight <= 100)) this.error = 'perf.weightRequired';
    else if ((this.v.measureType === 'Number' || this.v.measureType === 'Currency') && (this.v.targetValue === null || this.v.targetValue === '')) this.error = 'perf.targetRequired';
    if (this.error) return;
    const n = (x: any) => (x === '' || x == null ? null : +x);
    const body = {
      id: this.data.goal?.id ?? 0,
      cycleId: this.data.cycleId,
      level: this.level,
      userId: this.level === 'Individual' ? this.data.plan?.employee.id : null,
      departmentCode: this.level === 'Department' ? this.v.departmentCode.trim() : null,
      parentGoalId: this.level === 'Company' ? null : this.v.parentGoalId,
      title: this.v.title.trim(),
      description: this.v.description?.trim() || null,
      measureType: this.v.measureType,
      startValue: n(this.v.startValue),
      targetValue: n(this.v.targetValue),
      unit: this.v.unit?.trim() || null,
      weight: this.level === 'Individual' ? +this.v.weight : 0,
      dueDate: this.v.dueDate || null,
    };
    this.saving = true;
    this.http.POST(PerformanceController.saveGoal, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}

// ---------------------------------------------------------------------- progress

@Component({
  selector: 'app-goal-progress-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'perf.updateProgress' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="section-label">{{ g.title }}</div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="usesValue">
          <mat-label>{{ 'perf.currentValue' | translate }}</mat-label>
          <input matInput type="number" [(ngModel)]="value" dir="ltr" />
          <span matTextSuffix>{{ g.unit }}</span>
          <mat-hint dir="ltr">{{ g.startValue ?? 0 | number: '1.0-2' }} → {{ g.targetValue | number: '1.0-2' }}</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="!usesValue">
          <mat-label>{{ 'perf.progress' | translate }}</mat-label>
          <input matInput type="number" min="0" max="100" [(ngModel)]="progress" dir="ltr" />
          <span matTextSuffix>%</span>
        </mat-form-field>
        <div class="d-flex align-items-center">
          <app-perf-meter [value]="preview" class="w-100"></app-perf-meter>
        </div>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'perf.note' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="note" maxlength="1000"></textarea>
      </mat-form-field>
      <div class="m-t-12">
        <mat-radio-group [(ngModel)]="status" class="d-flex gap-16 flex-wrap">
          <mat-radio-button value="Active">{{ 'perf.status.Active' | translate }}</mat-radio-button>
          <mat-radio-button value="Completed">{{ 'perf.status.Completed' | translate }}</mat-radio-button>
          <mat-radio-button value="Cancelled" *ngIf="data.canCancel">{{ 'perf.status.Cancelled' | translate }}</mat-radio-button>
        </mat-radio-group>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class GoalProgressDialogComponent {
  g: Goal;
  value: number | null;
  progress: number;
  note = '';
  status: GoalStatus = 'Active';
  saving = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<GoalProgressDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { goal: Goal; canCancel: boolean }
  ) {
    this.g = data.goal;
    this.value = this.g.currentValue ?? null;
    this.progress = this.g.progress;
  }

  get usesValue(): boolean {
    return this.g.measureType !== 'Milestone' && this.g.targetValue != null;
  }

  /** same rule as the server */
  get preview(): number {
    if (this.status === 'Completed' && this.g.measureType === 'Milestone') return 100;
    if (!this.usesValue || this.value === null || (this.value as any) === '') return Math.min(100, Math.max(0, +this.progress || 0));
    const start = this.g.startValue ?? 0;
    const span = (this.g.targetValue ?? 0) - start;
    if (span === 0) return +this.value >= (this.g.targetValue ?? 0) ? 100 : 0;
    return Math.round(Math.min(100, Math.max(0, ((+this.value - start) / span) * 100)));
  }

  save(): void {
    this.saving = true;
    const body = {
      goalId: this.g.id,
      value: this.usesValue && this.value !== null && (this.value as any) !== '' ? +this.value : null,
      progress: this.usesValue ? null : +this.progress || 0,
      note: this.note.trim() || null,
      status: this.status,
    };
    this.http.POST(PerformanceController.goalProgress, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(r)) this.ref.close(true);
    });
  }
}

// ---------------------------------------------------------------------- rating

@Component({
  selector: 'app-rate-plan-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data.self ? 'perf.selfRate' : 'perf.rateGoals') | translate }} · {{ data.plan.employee.name }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="ess-note m-b-12">{{ (data.self ? 'perf.selfRateHint' : 'perf.rateHint') | translate: { n: data.plan.ratingScale } }}</div>
      <table class="lines">
        <thead>
          <tr>
            <th>{{ 'perf.goal' | translate }}</th>
            <th>{{ 'perf.weight' | translate }}</th>
            <th>{{ 'perf.progress' | translate }}</th>
            <th *ngIf="!data.self">{{ 'perf.selfRating' | translate }}</th>
            <th>{{ 'perf.rating' | translate }}</th>
            <th>{{ 'perf.comment' | translate }}</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let r of rows">
            <td style="min-width: 180px">{{ r.goal.title }}</td>
            <td dir="ltr">{{ r.goal.weight | number: '1.0-2' }}%</td>
            <td dir="ltr">{{ r.goal.progress }}%</td>
            <td *ngIf="!data.self" dir="ltr">{{ r.goal.selfRating ? r.goal.selfRating + '/' + data.plan.ratingScale : '—' }}</td>
            <td style="width: 110px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="r.rating">
                  <mat-option *ngFor="let s of scale" [value]="s">{{ s }}</mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td style="min-width: 200px">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <input matInput [(ngModel)]="r.comment" maxlength="1000" />
              </mat-form-field>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="m-t-12" *ngIf="!data.self">
        <div class="d-flex align-items-center gap-12 m-b-8">
          <span class="muted-text">{{ 'perf.expectedScore' | translate }}</span>
          <span class="score-big" dir="ltr" style="font-size: 20px">{{ expected === null ? '—' : (expected | number: '1.0-1') + '%' }}</span>
        </div>
        <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
          <mat-label>{{ 'perf.managerSummary' | translate }}</mat-label>
          <textarea matInput rows="3" [(ngModel)]="summary" maxlength="2000"></textarea>
        </mat-form-field>
      </div>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.submit' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./performance.scss'],
})
export class RatePlanDialogComponent {
  rows: { goal: Goal; rating: number | null; comment: string }[];
  scale: number[];
  summary = '';
  error = '';
  saving = false;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<RatePlanDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { plan: GoalPlan; self: boolean }
  ) {
    this.scale = Array.from({ length: data.plan.ratingScale }, (_, i) => i + 1);
    this.rows = data.plan.goals
      .filter((g) => g.status !== 'Cancelled')
      .map((g) => ({
        goal: g,
        rating: (data.self ? g.selfRating : g.managerRating ?? g.selfRating) ?? null,
        comment: (data.self ? g.selfComment : g.managerComment) ?? '',
      }));
    this.summary = data.plan.managerSummary ?? '';
  }

  /** weighted ratings → 0..100, as the server computes the final score */
  get expected(): number | null {
    const rated = this.rows.filter((r) => r.rating);
    const w = rated.reduce((a, r) => a + r.goal.weight, 0);
    if (!w) return null;
    return (rated.reduce((a, r) => a + (r.goal.weight * r.rating!) / this.data.plan.ratingScale, 0) / w) * 100;
  }

  async save(): Promise<void> {
    this.error = '';
    if (this.rows.some((r) => !r.rating)) {
      this.error = 'perf.rateAll';
      return;
    }
    if (!(await this.alert.confirm(this.data.self ? 'perf.confirmSelfRate' : 'perf.confirmRate'))) return;
    const body = {
      planId: this.data.plan.id,
      ratings: this.rows.map((r) => ({ goalId: r.goal.id, rating: r.rating, comment: r.comment.trim() || null })),
      summary: this.data.self ? null : this.summary.trim() || null,
    };
    this.saving = true;
    this.http.POST(this.data.self ? PerformanceController.selfRate : PerformanceController.ratePlan, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r))) this.ref.close(true);
    });
  }
}
