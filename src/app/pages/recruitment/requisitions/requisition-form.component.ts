import { Component, Injector, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Subscription, debounceTime } from 'rxjs';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecruitmentAccessService } from '../common/recruitment-common';
import { BudgetCheck, EmploymentTypes, RecLookups, Requisition, RequisitionTypes, apiDate } from '../recruitment.models';

/** New / edit job requisition (draft or rejected), with live plan & budget check (BR-02) and required data (BR-03). */
@Component({
  selector: 'app-rec-requisition-form',
  templateUrl: './requisition-form.component.html',
})
export class RequisitionFormComponent extends BaseService implements OnInit, OnDestroy {
  id = 0;
  number = '';
  types = RequisitionTypes;
  employmentTypes = EmploymentTypes;
  lookups: RecLookups = { branches: [], departments: [], jobTitles: [], recruiters: [] };
  check?: BudgetCheck;
  names: Record<string, string | undefined> = {};
  saving = false;
  loading = false;
  errors: string[] = [];
  today = new Date();
  private sub?: Subscription;

  form = this.fb.group({
    id: [0],
    requestType: ['NewPosition', Validators.required],
    employmentType: ['FullTime', Validators.required],
    branchId: [null as number | null],
    departmentCode: ['', Validators.required],
    section: [''],
    jobTitle: ['', Validators.required],
    grade: [''],
    hiringManagerId: [null as number | null],
    reportingToId: [null as number | null],
    vacancies: [1, [Validators.required, Validators.min(1), Validators.max(500)]],
    replacedEmployeeId: [null as number | null],
    replacementReason: [''],
    expectedJoiningDate: [null as Date | null],
    workLocation: [''],
    workingSchedule: [''],
    jobDescription: [''],
    responsibilities: [''],
    qualifications: [''],
    minExperienceYears: [null as number | null, [Validators.min(0), Validators.max(60)]],
    experience: [''],
    skills: [''],
    certifications: [''],
    languages: [''],
    salaryFrom: [null as number | null, Validators.min(0)],
    salaryTo: [null as number | null, Validators.min(0)],
    allowances: [null as number | null, Validators.min(0)],
    costCenter: [''],
    exceptionJustification: [''],
  });

  constructor(
    public override injector: Injector,
    private fb: FormBuilder,
    private http: HttpService,
    private alert: AlertService,
    private rec: RecruitmentAccessService
  ) {
    super(injector);
  }

  get isReplacement(): boolean {
    const t = this.form.value.requestType;
    return t === 'Replacement' || t === 'TemporaryReplacement';
  }

  get estimatedCost(): number {
    const v = this.form.value;
    return ((+(v.salaryTo ?? v.salaryFrom ?? 0) || 0) + (+(v.allowances ?? 0) || 0)) * 12 * (+(v.vacancies ?? 0) || 0);
  }

  ngOnInit(): void {
    this.rec.lookups().subscribe((l) => (this.lookups = l));
    const v = this.activatedRoute.snapshot.paramMap.get('id');
    this.id = v ? +v : 0;
    if (this.id) this.load();
    else this.refreshCheck();
    this.sub = this.form.valueChanges.pipe(debounceTime(600)).subscribe(() => this.refreshCheck());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getRequisition(this.id)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      const r: Requisition = res.data;
      if (!r.canEdit) { this.router.navigate(['/recruitment/requisitions', this.id]); return; }
      this.number = r.requisitionNumber ?? '';
      this.names = { hiringManagerId: r.hiringManagerName, reportingToId: r.reportingToName, replacedEmployeeId: r.replacedEmployeeName };
      this.form.patchValue({ ...(r as any), expectedJoiningDate: r.expectedJoiningDate ? new Date(r.expectedJoiningDate) : null }, { emitEvent: false });
      this.check = r.budgetCheck;
    });
  }

  private body(): any {
    const v = this.form.getRawValue();
    return { ...v, expectedJoiningDate: apiDate(v.expectedJoiningDate), branchId: v.branchId || null };
  }

  refreshCheck(): void {
    const v = this.form.value;
    if (!v.departmentCode || !v.jobTitle) { this.check = undefined; return; }
    this.http.POST(RecruitmentController.checkBudget, this.body()).subscribe((res) => {
      if (res.isSuccess) this.check = res.data;
    });
  }

  budgetTone(): string {
    const s = this.check?.status;
    return s === 'WithinPlan' ? 'success' : s === 'NoPlan' ? '' : 'error';
  }

  save(submit: boolean): void {
    this.errors = [];
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.errors = ['recruitment.common.fixErrors']; return; }
    const v = this.form.value;
    if (v.salaryFrom != null && v.salaryTo != null && +v.salaryFrom > +v.salaryTo) { this.errors = ['recruitment.requisitions.salaryRange']; return; }
    if (submit && this.check?.needsException && !v.exceptionJustification?.trim()) {
      this.errors = ['recruitment.requisitions.exceptionRequired'];
      return;
    }
    this.saving = true;
    this.http.POST(RecruitmentController.saveRequisition, this.body()).subscribe((res) => {
      if (!res.isSuccess) { this.saving = false; this.showErrors(res); return; }
      const id = res.data.id;
      if (!submit) {
        this.saving = false;
        this.alert.success('recruitment.requisitions.draftSaved');
        this.router.navigate(['/recruitment/requisitions', id]);
        return;
      }
      this.http.POST(RecruitmentController.submitRequisition(id)).subscribe((r2) => {
        this.saving = false;
        if (!r2.isSuccess) {
          // saved as draft: stay on the form of the saved draft and show what is missing
          this.showErrors(r2);
          if (!this.id) this.router.navigate(['/recruitment/requisitions', id, 'edit'], { replaceUrl: true }).then(() => { this.id = id; this.load(); });
          return;
        }
        this.alert.success('recruitment.requisitions.submitted');
        this.router.navigate(['/recruitment/requisitions', id]);
      });
    });
  }

  private showErrors(res: any): void {
    const list = Array.isArray(res.error) ? res.error : [];
    this.errors = [res.message, ...list].filter((x) => typeof x === 'string');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
