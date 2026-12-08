import { Component, Injector, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { Observable, Subject, debounceTime, distinctUntilChanged, filter, map, switchMap, takeUntil } from 'rxjs';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { ResponseDTO } from 'src/base/models/ResponseDTO';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import {
  EvalAssignment, EvalCycleDashboard, EvalEmployeeLookup, EvalJobName, EvalParticipant,
  EvalRaterType, GenerateParticipantsResult, RATER_TYPES, raterKey,
} from '../../evaluation360.models';

/** HR: one cycle - dashboard, generate participants, manage raters, launch / close / publish. */
@Component({
  selector: 'app-e360-cycle-detail',
  templateUrl: './cycle-detail.component.html',
})
export class CycleDetailComponent extends BaseService implements OnInit, OnDestroy {
  cycleId = 0;
  dash: EvalCycleDashboard | null = null;
  participants: EvalParticipant[] = [];
  total = 0;
  pageIndex = 0;
  pageSize = 20;
  search = new FormControl<string>('');
  statusFilter = '';
  busy = false;

  // generate
  showGenerate = false;
  jobs: EvalJobName[] = [];
  genJobs = new Set<string>();
  replaceExisting = false;
  genResult: GenerateParticipantsResult | null = null;

  // raters
  expanded: EvalParticipant | null = null;
  assignments: EvalAssignment[] = [];
  newRaterType: EvalRaterType = 'Peer';
  raterSearch = new FormControl<string | EvalEmployeeLookup>('');
  raterOptions$: Observable<EvalEmployeeLookup[]>;

  readonly raterTypes = RATER_TYPES.filter((t) => t !== 'Self');
  readonly raterKey = raterKey;
  columns = ['employee', 'job', 'manager', 'progress', 'score', 'actions'];
  raterColumns = ['r_rater', 'r_relationship', 'r_status', 'r_submitted', 'r_actions'];

  private destroy$ = new Subject<void>();

  constructor(public override injector: Injector, private httpService: HttpService, private alert: AlertService) {
    super(injector);
  }

  ngOnInit(): void {
    this.cycleId = +(this.activatedRoute.snapshot.paramMap.get('id') ?? 0);
    this.refresh();

    this.search.valueChanges.pipe(debounceTime(400), distinctUntilChanged(), takeUntil(this.destroy$)).subscribe(() => {
      this.pageIndex = 0;
      this.loadParticipants();
    });

    this.raterOptions$ = this.raterSearch.valueChanges.pipe(
      debounceTime(300),
      filter((v): v is string => typeof v === 'string' && v.trim().length >= 2),
      distinctUntilChanged(),
      switchMap((v) => this.httpService.GET(Evaluation360Controller.getEmployees, [{ key: 'search', value: v.trim() }])),
      map((res) => (res.isSuccess ? (res.data as EvalEmployeeLookup[]) : []))
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get status() {
    return this.dash?.cycle.status;
  }

  get canEditParticipants(): boolean {
    return this.status === 'Draft' || this.status === 'Active';
  }

  // ---------------------------------------------------------------- loading
  refresh(): void {
    this.httpService.GET(Evaluation360Controller.dashboard(this.cycleId)).subscribe((res) => {
      if (this.alert.fromResponse(res)) this.dash = res.data;
    });
    this.loadParticipants();
    if (this.expanded) this.loadAssignments(this.expanded);
  }

  loadParticipants(): void {
    this.httpService
      .GET(Evaluation360Controller.getParticipants, [
        { key: 'CycleId', value: this.cycleId },
        { key: 'Search', value: this.search.value },
        { key: 'Status', value: this.statusFilter },
        { key: 'PageIndex', value: this.pageIndex + 1 },
        { key: 'PageSize', value: this.pageSize },
      ])
      .subscribe((res) => {
        if (!res.isSuccess) return;
        this.participants = res.data ?? [];
        this.total = res.dataPages?.total ?? this.participants.length;
      });
  }

  onPage(e: PageEvent): void {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.loadParticipants();
  }

  onStatusFilter(): void {
    this.pageIndex = 0;
    this.loadParticipants();
  }

  // ---------------------------------------------------------------- life cycle
  launch() { this.run('evaluation.cycleDetail.confirmLaunch', Evaluation360Controller.launch(this.cycleId)); }
  remind() { this.run('evaluation.cycleDetail.confirmRemind', Evaluation360Controller.sendReminders(this.cycleId)); }
  close() { this.run('evaluation.cycleDetail.confirmClose', Evaluation360Controller.close(this.cycleId)); }
  reopen() { this.run('evaluation.cycleDetail.confirmReopen', Evaluation360Controller.reopen(this.cycleId)); }
  publish() { this.run('evaluation.cycleDetail.confirmPublish', Evaluation360Controller.publish(this.cycleId)); }
  cancel() { this.run('evaluation.cycleDetail.confirmCancel', Evaluation360Controller.cancel(this.cycleId), true); }

  async deleteCycle() {
    if (!(await this.alert.confirm('evaluation.cycleDetail.confirmDelete', null, 'actions.delete', true))) return;
    this.httpService.POST(Evaluation360Controller.deleteCycle(this.cycleId)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.back();
    });
  }

  exportExcel(): void {
    this.httpService.GETFile(Evaluation360Controller.exportResults(this.cycleId)).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Evaluation360_${this.dash?.cycle.name ?? this.cycleId}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.alert.error(),
    });
  }

  back(): void {
    this.router.navigate(['/evaluation/admin/cycles']);
  }

  // ---------------------------------------------------------------- generate
  toggleGenerate(): void {
    this.showGenerate = !this.showGenerate;
    this.genResult = null;
    if (this.showGenerate && !this.jobs.length) {
      this.httpService.GET(Evaluation360Controller.getJobNames).subscribe((res) => {
        if (res.isSuccess) this.jobs = (res.data as EvalJobName[]).filter((j) => !!j.templateId);
      });
    }
  }

  toggleGenJob(job: string): void {
    this.genJobs.has(job) ? this.genJobs.delete(job) : this.genJobs.add(job);
  }

  generate(): void {
    this.busy = true;
    this.httpService
      .POST(Evaluation360Controller.generateParticipants, {
        cycleId: this.cycleId,
        jobNames: [...this.genJobs],
        replaceExisting: this.replaceExisting,
      })
      .subscribe((res) => {
        this.busy = false;
        if (!this.alert.fromResponse(res)) return;
        this.genResult = res.data;
        this.refresh();
      });
  }

  // ---------------------------------------------------------------- raters
  toggleRaters(p: EvalParticipant): void {
    this.expanded = this.expanded?.id === p.id ? null : p;
    this.assignments = [];
    this.raterSearch.setValue('');
    if (this.expanded) this.loadAssignments(p);
  }

  loadAssignments(p: EvalParticipant): void {
    this.httpService.GET(Evaluation360Controller.getAssignments(p.id)).subscribe((res) => {
      if (res.isSuccess) this.assignments = res.data ?? [];
    });
  }

  displayEmployee = (e: EvalEmployeeLookup | string | null): string => (typeof e === 'string' ? e : e?.name ?? '');

  addRater(p: EvalParticipant, emp: EvalEmployeeLookup): void {
    this.httpService
      .POST(Evaluation360Controller.addAssignment, {
        participantId: p.id,
        raterId: emp.id,
        raterType: emp.id === p.employeeId ? 'Self' : this.newRaterType,
      })
      .subscribe((res) => {
        this.raterSearch.setValue('');
        if (this.alert.fromResponse(res, 'evaluation.cycleDetail.raterAdded')) this.refresh();
      });
  }

  async removeRater(a: EvalAssignment) {
    if (!(await this.alert.confirm('evaluation.cycleDetail.confirmRemoveRater', { name: a.raterName }, 'actions.delete', true))) return;
    this.httpService.POST(Evaluation360Controller.removeAssignment(a.id)).subscribe((res) => {
      if (this.alert.fromResponse(res)) this.refresh();
    });
  }

  async removeParticipant(p: EvalParticipant) {
    if (!(await this.alert.confirm('evaluation.cycleDetail.confirmRemoveParticipant', { name: p.employeeName }, 'actions.delete', true))) return;
    this.httpService.POST(Evaluation360Controller.removeParticipant(p.id)).subscribe((res) => {
      if (this.alert.fromResponse(res)) this.refresh();
    });
  }

  openReport(p: EvalParticipant): void {
    this.router.navigate(['/evaluation/report', p.id]);
  }

  progress(p: EvalParticipant): number {
    return p.totalRaters ? Math.round((p.submittedRaters * 100) / p.totalRaters) : 0;
  }

  private async run(confirmKey: string, url: string, danger = false) {
    if (!(await this.alert.confirm(confirmKey, null, 'actions.confirm', danger))) return;
    this.busy = true;
    this.httpService.POST(url).subscribe((res: ResponseDTO) => {
      this.busy = false;
      if (this.alert.fromResponse(res)) {
        this.alert.success(res.message);
        this.refresh();
      }
    });
  }
}
