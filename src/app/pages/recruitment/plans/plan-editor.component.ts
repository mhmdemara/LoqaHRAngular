import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent, RecruitmentAccessService } from '../common/recruitment-common';
import { Lookup, NeedReasons, Plan, PlanLine, RecLookups } from '../recruitment.models';

/** HR: manpower plan with its lines (approved headcount / budget per department + job). */
@Component({
  selector: 'app-rec-plan-editor',
  templateUrl: './plan-editor.component.html',
})
export class PlanEditorComponent extends BaseService implements OnInit {
  id = 0;
  plan: Plan = this.empty();
  lookups: RecLookups = { branches: [], departments: [], jobTitles: [], recruiters: [] };
  reasons = NeedReasons;
  loading = false;
  saving = false;
  errors: string[] = [];

  constructor(
    public override injector: Injector,
    private http: HttpService,
    private alert: AlertService,
    private access: RecruitmentAccessService,
    private dialog: MatDialog
  ) {
    super(injector);
  }

  ngOnInit(): void {
    this.access.lookups().subscribe((l) => (this.lookups = l));
    this.activatedRoute.paramMap.subscribe((p) => {
      const v = p.get('id');
      this.id = v && v !== 'new' ? +v : 0;
      if (this.id) this.load(); else this.plan = this.empty();
    });
  }

  get readonly(): boolean { return this.plan.status === 'Closed'; }
  get totalHeadcount(): number { return this.plan.lines.reduce((s, l) => s + (+l.approvedHeadcount || 0), 0); }
  get totalBudget(): number { return this.plan.lines.reduce((s, l) => s + (+l.budget || 0), 0); }

  private empty(): Plan {
    return { id: 0, planNumber: '', fiscalYear: new Date().getFullYear(), title: '', status: 'Draft', linesCount: 0, approvedHeadcount: 0, budget: 0, lines: [], files: [] };
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getPlan(this.id)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.plan = res.data;
    });
  }

  addLine(): void {
    this.plan.lines = [...this.plan.lines, { id: 0, branchId: null, departmentCode: '', jobTitle: '', approvedHeadcount: 1, plannedHires: 1, budget: 0, needReason: 'Expansion' }];
  }

  removeLine(l: PlanLine): void {
    this.plan.lines = this.plan.lines.filter((x) => x !== l);
  }

  branchName(id?: number | null): string {
    return this.lookups.branches.find((b: Lookup) => +b.value === id)?.name ?? '';
  }

  save(): void {
    this.errors = [];
    if (!this.plan.title?.trim()) this.errors.push('recruitment.plans.titleRequired');
    if (this.plan.lines.some((l) => !l.departmentCode?.trim() || !l.jobTitle?.trim())) this.errors.push('recruitment.plans.lineRequired');
    if (this.errors.length) return;
    this.saving = true;
    const body = {
      id: this.plan.id, fiscalYear: +this.plan.fiscalYear, title: this.plan.title, justification: this.plan.justification,
      lines: this.plan.lines.map((l) => ({ ...l, approvedHeadcount: +l.approvedHeadcount || 0, plannedHires: +l.plannedHires || 0, budget: +l.budget || 0 })),
    };
    this.http.POST(RecruitmentController.savePlan, body).subscribe((res) => {
      this.saving = false;
      if (!this.alert.fromResponse(res, 'shared.savedSuccessfully')) return;
      this.access.reset();
      if (!this.id) this.router.navigate(['/recruitment/plans', res.data]);
      else this.load();
    });
  }

  async activate(): Promise<void> {
    if (!(await this.alert.confirm('recruitment.plans.confirmActivate'))) return;
    this.http.POST(RecruitmentController.activatePlan(this.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'recruitment.plans.activated')) this.load();
    });
  }

  close(): void {
    this.dialog.open(RecReasonDialogComponent, { width: '480px', maxWidth: '95vw', data: { titleKey: 'recruitment.plans.close', danger: true } })
      .afterClosed().subscribe((r) => {
        if (!r) return;
        this.http.POST(RecruitmentController.closePlan(this.id), { reason: r.reason }).subscribe((res) => {
          if (this.alert.fromResponse(res, 'recruitment.plans.closed')) this.load();
        });
      });
  }

  async remove(): Promise<void> {
    if (!(await this.alert.confirm('recruitment.plans.confirmDelete', undefined, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deletePlan(this.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.router.navigate(['/recruitment/plans']);
    });
  }
}
