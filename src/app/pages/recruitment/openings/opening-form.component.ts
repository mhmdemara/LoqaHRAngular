import { Component, Injector, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecruitmentAccessService } from '../common/recruitment-common';
import { EmploymentTypes, Opening, RecLookups, ScreeningTemplate, apiDate } from '../recruitment.models';

/**
 * New / edit job opening. New openings come from an approved requisition (pre-filled);
 * HR can open one without a requisition with a recorded reason (BR-01 exception).
 */
@Component({
  selector: 'app-rec-opening-form',
  templateUrl: './opening-form.component.html',
})
export class OpeningFormComponent extends BaseService implements OnInit {
  id = 0;
  reference = '';
  requisitionNumber = '';
  lookups: RecLookups = { branches: [], departments: [], jobTitles: [], recruiters: [] };
  screeningTemplates: ScreeningTemplate[] = [];
  employmentTypes = EmploymentTypes;
  hiringManagerName?: string;
  loading = false;
  saving = false;
  errors: string[] = [];

  form = this.fb.group({
    id: [0],
    requisitionId: [null as number | null],
    isWithoutRequisition: [false],
    exceptionReason: [''],
    title: ['', [Validators.required, Validators.maxLength(150)]],
    titleAr: [''],
    branchId: [null as number | null],
    departmentCode: ['', Validators.required],
    jobTitle: ['', Validators.required],
    employmentType: ['FullTime'],
    workLocation: [''],
    vacancies: [1, [Validators.required, Validators.min(1)]],
    recruiterId: [null as number | null],
    hiringManagerId: [null as number | null],
    screeningTemplateId: [null as number | null],
    description: [''],
    descriptionAr: [''],
    requirements: [''],
    minExperienceYears: [null as number | null, [Validators.min(0), Validators.max(60)]],
    showSalary: [false],
    salaryFrom: [null as number | null, Validators.min(0)],
    salaryTo: [null as number | null, Validators.min(0)],
    isPublic: [true],
    publishDate: [null as Date | null],
    closeDate: [null as Date | null],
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

  get exception(): boolean { return !!this.form.value.isWithoutRequisition; }

  ngOnInit(): void {
    this.rec.lookups().subscribe((l) => (this.lookups = l));
    this.http.GET(RecruitmentController.screeningTemplates).subscribe((res) => {
      this.screeningTemplates = res.isSuccess ? (res.data ?? []).filter((t: ScreeningTemplate) => t.isActive || t.id === this.form.value.screeningTemplateId) : [];
    });
    const v = this.activatedRoute.snapshot.paramMap.get('id');
    const q = this.activatedRoute.snapshot.queryParamMap;
    this.id = v ? +v : 0;
    if (this.id) this.load();
    else if (q.get('requisitionId')) this.fromRequisition(+q.get('requisitionId')!);
    else if (q.get('exception')) {
      this.form.patchValue({ isWithoutRequisition: true, publishDate: new Date(), closeDate: new Date(Date.now() + 30 * 86400000) });
      this.form.controls.exceptionReason.setValidators(Validators.required);
    } else this.router.navigate(['/recruitment/requisitions'], { queryParams: { tab: 'open' } });
  }

  private patch(o: Partial<Opening>): void {
    this.form.patchValue({
      ...(o as any),
      publishDate: o.publishDate ? new Date(o.publishDate) : null,
      closeDate: o.closeDate ? new Date(o.closeDate) : null,
    });
  }

  fromRequisition(reqId: number): void {
    this.loading = true;
    this.http.GET(RecruitmentController.openingFromRequisition(reqId)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) { this.router.navigate(['/recruitment/requisitions', reqId]); return; }
      this.patch(res.data);
      this.http.GET(RecruitmentController.getRequisition(reqId)).subscribe((r) => {
        if (r.isSuccess) { this.requisitionNumber = r.data.requisitionNumber; this.hiringManagerName = r.data.hiringManagerName; }
      });
    });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getOpening(this.id)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      const o: Opening = res.data;
      if (!o.canEdit) { this.router.navigate(['/recruitment/openings', this.id]); return; }
      this.reference = o.referenceNumber ?? '';
      this.requisitionNumber = o.requisitionNumber ?? '';
      this.hiringManagerName = o.hiringManagerName;
      this.patch(o);
    });
  }

  save(): void {
    this.errors = [];
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.errors = ['recruitment.common.fixErrors']; return; }
    const v = this.form.getRawValue();
    if (v.closeDate && v.publishDate && v.closeDate < v.publishDate) { this.errors = ['recruitment.openings.closeBeforePublish']; return; }
    this.saving = true;
    this.http.POST(RecruitmentController.saveOpening, {
      ...v, publishDate: apiDate(v.publishDate), closeDate: apiDate(v.closeDate), branchId: v.branchId || null,
    }).subscribe((res) => {
      this.saving = false;
      if (!res.isSuccess) {
        this.errors = [res.message, ...(Array.isArray(res.error) ? res.error : [])];
        return;
      }
      this.alert.success('shared.savedSuccessfully');
      this.router.navigate(['/recruitment/openings', res.data.id]);
    });
  }
}
