import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Observable, Subject, debounceTime, distinctUntilChanged, switchMap, takeUntil } from 'rxjs';
import {
  CYCLE_STATUS_LABELS, EvalAssignment, EvalCycleDashboard, EvalEmployeeLookup, EvalJobName, EvalParticipant,
  EvalParticipantFilter, EvalRaterType, GenerateParticipantsResult, RATER_TYPES, raterLabel,
} from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** HR: one cycle - dashboard, generate participants, manage raters, launch / close / publish. */
@Component({
  selector: 'app-e360-cycle-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './cycle-detail.component.html',
})
export class CycleDetailComponent implements OnInit, OnDestroy {
  cycleId = 0;
  dash?: EvalCycleDashboard;
  participants: EvalParticipant[] = [];
  total = 0;
  filter: EvalParticipantFilter = { cycleId: 0, search: '', status: '', pageIndex: 1, pageSize: 20 };

  error?: Eval360Error;
  info?: string;
  busy = false;
  showWarnings = false;

  // generate panel
  showGenerate = false;
  jobs: EvalJobName[] = [];
  genJobs = new Set<string>();
  replaceExisting = false;
  genResult?: GenerateParticipantsResult;

  // raters of the expanded participant
  expandedId: number | null = null;
  assignments: EvalAssignment[] = [];
  raterSearch = '';
  raterResults: EvalEmployeeLookup[] = [];
  newRaterType: EvalRaterType = 'Peer';

  readonly raterTypes = RATER_TYPES;
  readonly label = raterLabel;
  readonly statusLabel = CYCLE_STATUS_LABELS;

  private search$ = new Subject<string>();
  private raterSearch$ = new Subject<string>();
  private destroy$ = new Subject<void>();

  constructor(private api: Evaluation360Service, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.cycleId = +(this.route.snapshot.paramMap.get('id') ?? 0);
    this.filter.cycleId = this.cycleId;
    this.loadDashboard();
    this.loadParticipants();

    this.search$.pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$)).subscribe(() => {
      this.filter.pageIndex = 1;
      this.loadParticipants();
    });
    this.raterSearch$.pipe(
      debounceTime(300), distinctUntilChanged(),
      switchMap(s => this.api.searchEmployees(s)),
      takeUntil(this.destroy$),
    ).subscribe({ next: r => (this.raterResults = r), error: e => (this.error = e) });
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  get status() { return this.dash?.cycle.status; }
  get canEditParticipants(): boolean { return this.status === 'Draft' || this.status === 'Active'; }
  get pages(): number { return Math.max(1, Math.ceil(this.total / this.filter.pageSize)); }

  // ---------------------------------------------------------------- loading
  loadDashboard(): void {
    this.api.getDashboard(this.cycleId).subscribe({ next: d => (this.dash = d), error: e => (this.error = e) });
  }

  loadParticipants(): void {
    this.api.getParticipants(this.filter).subscribe({
      next: p => { this.participants = p.items; this.total = p.total; },
      error: e => (this.error = e),
    });
  }

  onSearch(v: string): void { this.search$.next(v); }

  onStatusFilter(): void { this.filter.pageIndex = 1; this.loadParticipants(); }

  page(delta: number): void {
    const next = this.filter.pageIndex + delta;
    if (next < 1 || next > this.pages) return;
    this.filter.pageIndex = next;
    this.loadParticipants();
  }

  refresh(): void { this.loadDashboard(); this.loadParticipants(); if (this.expandedId) this.loadAssignments(this.expandedId); }

  // ---------------------------------------------------------------- life cycle actions
  launch(): void { this.confirmRun('Launch the cycle and notify all raters?', this.api.launch(this.cycleId)); }
  remind(): void { this.confirmRun('Send a reminder to all raters with pending evaluations?', this.api.sendReminders(this.cycleId)); }
  close(): void { this.confirmRun('Close the cycle? Raters will not be able to submit and final scores will be calculated.', this.api.close(this.cycleId)); }
  reopen(): void { this.confirmRun('Reopen the cycle for raters?', this.api.reopen(this.cycleId)); }
  publish(): void { this.confirmRun('Publish results? Employees will be notified and can see their summary (if enabled).', this.api.publish(this.cycleId)); }
  cancel(): void { this.confirmRun('Cancel this cycle?', this.api.cancel(this.cycleId)); }

  deleteCycle(): void {
    if (!confirm('Delete this cycle and all its participants?')) return;
    this.api.deleteCycle(this.cycleId).subscribe({
      next: () => this.router.navigate(['../'], { relativeTo: this.route }),
      error: e => (this.error = e),
    });
  }

  exportExcel(): void {
    this.api.exportResults(this.cycleId).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Evaluation360_${this.dash?.cycle.name ?? this.cycleId}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: e => (this.error = e),
    });
  }

  // ---------------------------------------------------------------- generate
  openGenerate(): void {
    this.showGenerate = !this.showGenerate;
    this.genResult = undefined;
    if (this.showGenerate && !this.jobs.length) {
      this.api.getJobNames().subscribe({ next: j => (this.jobs = j.filter(x => !!x.templateId)), error: e => (this.error = e) });
    }
  }

  toggleGenJob(job: string): void { this.genJobs.has(job) ? this.genJobs.delete(job) : this.genJobs.add(job); }

  generate(): void {
    this.busy = true;
    this.error = undefined;
    this.api.generateParticipants({
      cycleId: this.cycleId,
      jobNames: [...this.genJobs],
      replaceExisting: this.replaceExisting,
    }).subscribe({
      next: r => { this.busy = false; this.genResult = r; this.refresh(); },
      error: e => { this.busy = false; this.error = e; },
    });
  }

  // ---------------------------------------------------------------- participants & raters
  toggleRaters(p: EvalParticipant): void {
    if (this.expandedId === p.id) { this.expandedId = null; return; }
    this.expandedId = p.id;
    this.raterSearch = '';
    this.raterResults = [];
    this.loadAssignments(p.id);
  }

  loadAssignments(participantId: number): void {
    this.api.getAssignments(participantId).subscribe({ next: a => (this.assignments = a), error: e => (this.error = e) });
  }

  onRaterSearch(v: string): void { if (v.trim().length >= 2) this.raterSearch$.next(v.trim()); }

  addRater(p: EvalParticipant, emp: EvalEmployeeLookup): void {
    this.api.addAssignment(p.id, emp.id, emp.id === p.employeeId ? 'Self' : this.newRaterType).subscribe({
      next: () => { this.raterResults = []; this.raterSearch = ''; this.refresh(); },
      error: e => (this.error = e),
    });
  }

  removeRater(a: EvalAssignment): void {
    if (!confirm(`Remove ${a.raterName} from the raters?`)) return;
    this.api.removeAssignment(a.id).subscribe({ next: () => this.refresh(), error: e => (this.error = e) });
  }

  removeParticipant(p: EvalParticipant): void {
    if (!confirm(`Remove ${p.employeeName} from this cycle?`)) return;
    this.api.removeParticipant(p.id).subscribe({ next: () => this.refresh(), error: e => (this.error = e) });
  }

  progress(p: EvalParticipant): number { return p.totalRaters ? Math.round((p.submittedRaters * 100) / p.totalRaters) : 0; }

  private confirmRun(question: string, action: Observable<string>): void {
    if (!confirm(question)) return;
    this.busy = true;
    this.error = undefined;
    this.info = undefined;
    action.subscribe({
      next: m => { this.busy = false; this.info = m; this.refresh(); },
      error: e => { this.busy = false; this.error = e; },
    });
  }
}
