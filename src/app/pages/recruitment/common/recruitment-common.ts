import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Inject, Injectable, Input, NgModule, OnChanges, Output, forwardRef } from '@angular/core';
import { ControlValueAccessor, FormArray, FormBuilder, FormGroup, FormsModule, NG_VALUE_ACCESSOR, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, debounceTime, distinctUntilChanged, map, of, shareReplay, switchMap } from 'rxjs';
import { MaterialModule } from 'src/app/material.module';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { HttpService } from 'src/base/services/http.service';
import { SharedModule } from '../../shared/shared.module';
import {
  CandidateProfile, CandidateSources, RecAccess, RecAudit, RecLookups, ScreeningRecommendations, SkillKinds, Stages, UserLookup, WorkflowStepView, apiDate,
} from '../recruitment.models';

// =====================================================================================
//  Access + lookups (cached for the session of the page)
// =====================================================================================

@Injectable({ providedIn: 'root' })
export class RecruitmentAccessService {
  private access$?: Observable<RecAccess>;
  private lookups$?: Observable<RecLookups>;

  constructor(private http: HttpService) {}

  access(): Observable<RecAccess> {
    return (this.access$ ??= this.http.GET(RecruitmentController.access).pipe(
      map((r) => (r.isSuccess ? r.data : { isHrAdmin: false, isRecruiter: false, isTeam: false, canCreateRequisition: false })),
      shareReplay(1)
    ));
  }

  lookups(): Observable<RecLookups> {
    return (this.lookups$ ??= this.http.GET(RecruitmentController.lookups).pipe(
      map((r) => (r.isSuccess ? r.data : { branches: [], departments: [], jobTitles: [], recruiters: [] })),
      shareReplay(1)
    ));
  }

  /** After a change of roles / new lookups (e.g. a new plan line). */
  reset(): void {
    this.access$ = undefined;
    this.lookups$ = undefined;
  }
}

// =====================================================================================
//  Reason dialog (cancel / close / hold / reject ... BR-14)
// =====================================================================================

export interface ReasonDialogData {
  titleKey: string;
  messageKey?: string;
  required?: boolean;
  /** Ask a date as well (e.g. extend the close date). */
  dateLabelKey?: string;
  confirmKey?: string;
  danger?: boolean;
  /** Date in the past (e.g. actual joining date): no minimum, today as maximum. */
  pastDate?: boolean;
  /** Optional checkbox (e.g. "send the rejection e-mail"). */
  checkKey?: string;
  checkDefault?: boolean;
}

@Component({
  selector: 'app-rec-reason-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.titleKey | translate }}</h2>
    <mat-dialog-content>
      <p class="m-b-16" *ngIf="data.messageKey">{{ data.messageKey | translate }}</p>
      <mat-form-field appearance="outline" class="w-100" *ngIf="data.dateLabelKey">
        <mat-label>{{ data.dateLabelKey | translate }}</mat-label>
        <input matInput [matDatepicker]="dp" [(ngModel)]="date" [min]="data.pastDate ? null : today" [max]="data.pastDate ? today : null" required />
        <mat-datepicker-toggle matSuffix [for]="dp"></mat-datepicker-toggle>
        <mat-datepicker #dp></mat-datepicker>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100">
        <mat-label>{{ 'recruitment.common.reason' | translate }}</mat-label>
        <textarea matInput rows="3" maxlength="1000" [(ngModel)]="reason" [required]="data.required !== false" cdkFocusInitial></textarea>
        <mat-hint align="end">{{ reason.length }}/1000</mat-hint>
      </mat-form-field>
      <mat-checkbox color="primary" *ngIf="data.checkKey" [(ngModel)]="check">{{ data.checkKey | translate }}</mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button [color]="data.danger ? 'warn' : 'primary'" [disabled]="!valid" (click)="ok()">{{ (data.confirmKey || 'actions.confirm') | translate }}</button>
    </mat-dialog-actions>`,
})
export class RecReasonDialogComponent {
  reason = '';
  date: Date | null = null;
  today = new Date();
  check = false;

  constructor(@Inject(MAT_DIALOG_DATA) public data: ReasonDialogData, private ref: MatDialogRef<RecReasonDialogComponent>) {
    this.check = !!data.checkDefault;
  }

  get valid(): boolean {
    return (this.data.required === false || this.reason.trim().length > 0) && (!this.data.dateLabelKey || !!this.date);
  }

  ok(): void {
    if (this.valid) this.ref.close({ reason: this.reason.trim(), date: apiDate(this.date), check: this.check });
  }
}

// =====================================================================================
//  History timeline (audit + workflow steps)
// =====================================================================================

@Component({
  selector: 'app-rec-timeline',
  template: `
    <div class="rec-timeline" *ngIf="items?.length; else none">
      <div class="rec-tl-item" *ngFor="let h of items">
        <span class="rec-tl-dot" [ngClass]="tone(h)"></span>
        <div class="rec-tl-body">
          <div class="rec-tl-head">
            <strong>{{ ('recruitment.audit.' + h.action) | translate }}</strong>
            <span *ngIf="h.toStatus" class="rec-tl-status">
              <ng-container *ngIf="h.fromStatus">{{ statusKey(h.fromStatus) | translate }} → </ng-container>{{ statusKey(h.toStatus) | translate }}
            </span>
          </div>
          <div class="rec-tl-meta">
            {{ h.at | localizedDate: 'dd/MM/yyyy HH:mm' }} ·
            {{ h.byCandidate ? ('recruitment.common.candidate' | translate) : (h.byName || '—') }}
          </div>
          <div class="rec-tl-reason" *ngIf="h.reason">{{ h.reason }}</div>
        </div>
      </div>
    </div>
    <ng-template #none><div class="ess-empty small"><mat-icon>history</mat-icon><p>{{ 'recruitment.common.noHistory' | translate }}</p></div></ng-template>`,
})
export class RecTimelineComponent {
  @Input() items: RecAudit[] | null | undefined = [];
  /** 'stage' = application stages (recruitment.stages.X) else statuses.X */
  @Input() kind: 'status' | 'stage' = 'status';

  statusKey(s: string): string {
    if (/\d/.test(s)) return s; // dates (extend close date)
    if (this.kind === 'stage') {
      if ((Stages as readonly string[]).includes(s)) return 'recruitment.stages.' + s;
      if ((ScreeningRecommendations as readonly string[]).includes(s)) return 'recruitment.enums.screening.' + s;
    }
    return 'statuses.' + s;
  }

  tone(h: RecAudit): string {
    const s = h.toStatus ?? '';
    if (/Rejected|Cancelled|Withdrawn|Closed|Deleted/.test(s + h.action)) return 'error';
    if (/Approved|Published|Hired|Activated|Selected/.test(s + h.action)) return 'success';
    if (/OnHold|Pending|Submitted/.test(s + h.action)) return 'warning';
    return 'primary';
  }
}

@Component({
  selector: 'app-rec-workflow-steps',
  template: `
    <div class="rec-steps" *ngIf="steps?.length; else none">
      <div class="rec-step" *ngFor="let s of steps" [ngClass]="'st-' + s.status">
        <div class="rec-step-icon"><mat-icon>{{ icon(s.status) }}</mat-icon></div>
        <div>
          <div class="f-w-600">{{ s.assignedTo || '—' }} <app-status-badge [status]="s.status"></app-status-badge></div>
          <div class="rec-tl-meta" *ngIf="s.actionDate">
            {{ s.actionDate | localizedDate: 'dd/MM/yyyy HH:mm' }}<ng-container *ngIf="s.actionBy"> · {{ s.actionBy }}</ng-container>
            <ng-container *ngIf="s.onBehalfOf"> ({{ 'recruitment.common.onBehalfOf' | translate }} {{ s.onBehalfOf }})</ng-container>
          </div>
          <div class="rec-tl-reason" *ngIf="s.comment">{{ s.comment }}</div>
        </div>
      </div>
    </div>
    <ng-template #none><div class="text-muted">{{ 'recruitment.requisitions.notSubmitted' | translate }}</div></ng-template>`,
})
export class RecWorkflowStepsComponent {
  @Input() steps: WorkflowStepView[] | null | undefined = [];
  icon(s: string): string {
    return s === 'Approved' ? 'check_circle' : s === 'Rejected' ? 'cancel' : s === 'PendingApproval' ? 'hourglass_top' : s === 'Submitted' ? 'send' : 'radio_button_unchecked';
  }
}

// =====================================================================================
//  Employee picker (autocomplete on the users endpoint) - value = user id
// =====================================================================================

@Component({
  selector: 'app-rec-user-picker',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RecUserPickerComponent), multi: true }],
  template: `
    <mat-form-field appearance="outline" class="w-100">
      <mat-label>{{ label | translate }}</mat-label>
      <input matInput [matAutocomplete]="auto" [(ngModel)]="text" (ngModelChange)="search$.next($event)" (blur)="touched()" [required]="required" [disabled]="disabled" />
      <button mat-icon-button matSuffix type="button" *ngIf="value && !disabled" (click)="clear()" [attr.aria-label]="'actions.clear' | translate"><mat-icon>close</mat-icon></button>
      <mat-autocomplete #auto="matAutocomplete" (optionSelected)="pick($event.option.value)">
        <mat-option *ngFor="let u of options$ | async" [value]="u">
          {{ u.name }} <small class="text-muted" *ngIf="u.jobName"> · {{ u.jobName }}</small>
        </mat-option>
      </mat-autocomplete>
      <mat-hint *ngIf="hint">{{ hint | translate }}</mat-hint>
    </mat-form-field>`,
})
export class RecUserPickerComponent implements ControlValueAccessor, OnChanges {
  @Input() label = 'recruitment.common.employee';
  @Input() hint?: string;
  @Input() required = false;
  /** Name shown for the initial value. */
  @Input() initialName?: string | null;

  value: number | null = null;
  text = '';
  disabled = false;
  search$ = new Subject<string>();
  options$: Observable<UserLookup[]>;
  private onChange = (_: any) => {};
  private onTouched = () => {};

  constructor(private http: HttpService) {
    this.options$ = this.search$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((s) => (typeof s === 'string' && s.trim().length >= 1
        ? this.http.GET(RecruitmentController.users, [{ key: 'search', value: s.trim() }]).pipe(map((r) => r.data ?? []))
        : of([])))
    );
  }

  ngOnChanges(): void {
    if (this.initialName && this.value) this.text = this.initialName;
  }

  pick(u: UserLookup): void {
    this.value = u.id;
    this.text = u.name;
    this.onChange(u.id);
  }

  clear(): void {
    this.value = null;
    this.text = '';
    this.onChange(null);
  }

  touched(): void {
    // free text that was not picked from the list is ignored
    if (!this.value) this.text = '';
    this.onTouched();
  }

  writeValue(v: number | null): void {
    this.value = v ?? null;
    this.text = v ? this.initialName ?? '' : '';
  }
  registerOnChange(fn: any): void { this.onChange = fn; }
  registerOnTouched(fn: any): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled = d; }
}

// =====================================================================================
//  Candidate profile form (HR screens + careers portal)
// =====================================================================================

@Component({
  selector: 'app-rec-profile-form',
  templateUrl: './profile-form.component.html',
})
export class RecProfileFormComponent implements OnChanges {
  @Input() profile?: CandidateProfile | null;
  @Input() emailReadonly = false;
  @Input() showSource = false;
  @Input() mobileRequired = false;
  @Output() changed = new EventEmitter<void>();

  sources = CandidateSources.filter((s) => s !== 'CareersPortal');
  skillKinds = SkillKinds;
  form: FormGroup = this.build(null);

  constructor(private fb: FormBuilder) {}

  ngOnChanges(): void {
    this.form = this.build(this.profile ?? null);
  }

  get educations(): FormArray { return this.form.get('educations') as FormArray; }
  get experiences(): FormArray { return this.form.get('experiences') as FormArray; }
  get skills(): FormArray { return this.form.get('skills') as FormArray; }

  private build(p: CandidateProfile | null): FormGroup {
    const d = (v: any) => (v ? new Date(v) : null);
    const g = this.fb?.group({
      id: [p?.id ?? 0],
      fullName: [p?.fullName ?? '', [Validators.required, Validators.maxLength(150)]],
      email: [{ value: p?.email ?? '', disabled: this.emailReadonly }, [Validators.required, Validators.email]],
      mobile: [p?.mobile ?? '', this.mobileRequired ? [Validators.required, Validators.pattern(/^[+0-9 ()-]{7,20}$/)] : [Validators.pattern(/^[+0-9 ()-]{7,20}$/)]],
      dateOfBirth: [d(p?.dateOfBirth)],
      nationality: [p?.nationality ?? ''],
      city: [p?.city ?? ''],
      country: [p?.country ?? ''],
      currentJobTitle: [p?.currentJobTitle ?? ''],
      currentEmployer: [p?.currentEmployer ?? ''],
      totalExperienceYears: [p?.totalExperienceYears ?? null, [Validators.min(0), Validators.max(60)]],
      expectedSalary: [p?.expectedSalary ?? null, [Validators.min(0)]],
      noticePeriodDays: [p?.noticePeriodDays ?? null, [Validators.min(0), Validators.max(365)]],
      availabilityDate: [d(p?.availabilityDate)],
      linkedInUrl: [p?.linkedInUrl ?? '', [Validators.pattern(/^https?:\/\/.+/)]],
      source: [p?.source && p.source !== 'CareersPortal' ? p.source : 'Manual'],
      educations: this.fb.array((p?.educations ?? []).map((e) => this.edu(e))),
      experiences: this.fb.array((p?.experiences ?? []).map((e) => this.exp(e))),
      skills: this.fb.array((p?.skills ?? []).map((e) => this.skill(e))),
    });
    return g;
  }

  edu(e?: any): FormGroup {
    return this.fb.group({ degree: [e?.degree ?? '', Validators.required], university: [e?.university ?? ''], major: [e?.major ?? ''],
      graduationYear: [e?.graduationYear ?? null, [Validators.min(1950), Validators.max(2100)]], gpa: [e?.gpa ?? ''] });
  }
  exp(e?: any): FormGroup {
    return this.fb.group({ company: [e?.company ?? '', Validators.required], position: [e?.position ?? '', Validators.required],
      fromDate: [e?.fromDate ? new Date(e.fromDate) : null], toDate: [e?.toDate ? new Date(e.toDate) : null],
      responsibilities: [e?.responsibilities ?? ''], reasonForLeaving: [e?.reasonForLeaving ?? ''] });
  }
  skill(e?: any): FormGroup {
    return this.fb.group({ kind: [e?.kind ?? 'Skill'], name: [e?.name ?? '', Validators.required], level: [e?.level ?? ''], issuer: [e?.issuer ?? ''],
      expiresOn: [e?.expiresOn ? new Date(e.expiresOn) : null] });
  }

  add(arr: 'educations' | 'experiences' | 'skills'): void {
    const a = this.form.get(arr) as FormArray;
    a.push(arr === 'educations' ? this.edu() : arr === 'experiences' ? this.exp() : this.skill());
    this.changed.emit();
  }
  remove(arr: 'educations' | 'experiences' | 'skills', i: number): void {
    (this.form.get(arr) as FormArray).removeAt(i);
    this.form.markAsDirty();
    this.changed.emit();
  }

  /** Marks everything touched and returns the API model, or null when invalid. */
  value(): CandidateProfile | null {
    this.form.markAllAsTouched();
    if (this.form.invalid) return null;
    const v = this.form.getRawValue();
    return {
      ...v,
      dateOfBirth: apiDate(v.dateOfBirth),
      availabilityDate: apiDate(v.availabilityDate),
      experiences: v.experiences.map((e: any) => ({ ...e, fromDate: apiDate(e.fromDate), toDate: apiDate(e.toDate) })),
      skills: v.skills.map((s: any) => ({ ...s, expiresOn: apiDate(s.expiresOn) })),
    };
  }
}

// =====================================================================================

@NgModule({
  declarations: [RecReasonDialogComponent, RecTimelineComponent, RecWorkflowStepsComponent, RecUserPickerComponent, RecProfileFormComponent],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule, MaterialModule, SharedModule],
  exports: [RecReasonDialogComponent, RecTimelineComponent, RecWorkflowStepsComponent, RecUserPickerComponent, RecProfileFormComponent],
})
export class RecruitmentCommonModule {}
