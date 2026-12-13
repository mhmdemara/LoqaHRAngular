import { SelectionModel } from '@angular/cdk/collections';
import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RecReasonDialogComponent, RecruitmentAccessService } from '../common/recruitment-common';
import { Application, ApplicationListItem, BulkResult, CandidateSources, OpeningListItem, RecAccess, ReasonStages, Stages } from '../recruitment.models';

/** Asks the reason when the stage needs one (BR-07 history keeps it). Emits null when cancelled. */
export function askStageReason(dialog: MatDialog, stage: string): Observable<{ reason: string; notify: boolean } | null> {
  if (!ReasonStages.includes(stage)) return of({ reason: '', notify: false });
  const reject = stage === 'Rejected';
  return dialog
    .open(RecReasonDialogComponent, {
      width: '480px', maxWidth: '95vw',
      data: { titleKey: 'recruitment.applications.moveTo.' + stage, danger: stage !== 'OnHold', checkKey: reject ? 'recruitment.applications.notifyCandidate' : undefined, checkDefault: reject },
    })
    .afterClosed()
    .pipe(map((r) => (r ? { reason: r.reason, notify: !!r.check } : null)));
}

// =====================================================================================
//  Pipeline (list + bulk actions)
// =====================================================================================

@Component({
  selector: 'app-rec-applications',
  templateUrl: './applications-list.component.html',
})
export class ApplicationsListComponent extends BaseService implements OnInit {
  rows: ApplicationListItem[] = [];
  openings: OpeningListItem[] = [];
  access?: RecAccess;
  stages = Stages;
  manualStages = Stages.filter((s) => !['OfferPreparation', 'OfferSent', 'OfferAccepted', 'Hired'].includes(s));
  sources = CandidateSources;
  counts: Record<string, number> = {};
  selection = new SelectionModel<number>(true, []);
  loading = false;

  opening: number | null = null;
  stage: string | null = null;
  source: string | null = null;
  search = '';
  activeOnly = true;
  sortBy = 'appliedAt';
  pageIndex = 1;
  pageSize = 25;
  total = 0;
  moveTo: string | null = null;

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog, private rec: RecruitmentAccessService) {
    super(injector);
  }

  get columns(): string[] {
    return this.access?.isTeam ? ['select', 'candidate', 'job', 'experience', 'stage', 'source', 'applied'] : ['candidate', 'job', 'experience', 'stage', 'applied'];
  }

  ngOnInit(): void {
    const q = this.activatedRoute.snapshot.queryParamMap;
    this.opening = q.get('opening') ? +q.get('opening')! : null;
    this.stage = q.get('stage');
    if (this.stage === 'Rejected' || this.stage === 'Withdrawn') this.activeOnly = false;
    this.rec.access().subscribe((a) => (this.access = a));
    this.http.GET(RecruitmentController.getOpenings, [{ key: 'pageSize', value: 200 }]).subscribe((res) => (this.openings = res.data ?? []));
    this.load();
  }

  load(): void {
    this.loading = true;
    this.selection.clear();
    this.http.GET(RecruitmentController.getApplications, [
      { key: 'pageIndex', value: this.pageIndex }, { key: 'pageSize', value: this.pageSize }, { key: 'search', value: this.search },
      { key: 'jobOpeningId', value: this.opening }, { key: 'stage', value: this.stage }, { key: 'source', value: this.source },
      { key: 'activeOnly', value: this.activeOnly && !this.stage }, { key: 'sortBy', value: this.sortBy }, { key: 'sortDesc', value: this.sortBy !== 'name' },
    ]).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.rows = res.data ?? [];
      this.total = res.dataPages?.total ?? this.rows.length;
    });
    if (this.opening) {
      this.http.GET(RecruitmentController.stageCounts(this.opening)).subscribe((res) => (this.counts = res.isSuccess ? res.data : {}));
    } else this.counts = {};
  }

  filter(): void {
    this.pageIndex = 1;
    this.router.navigate([], { queryParams: { opening: this.opening, stage: this.stage }, replaceUrl: true });
    this.load();
  }

  pickStage(s: string | null): void {
    this.stage = this.stage === s ? null : s;
    this.filter();
  }

  page(e: PageEvent): void {
    this.pageIndex = e.pageIndex + 1;
    this.pageSize = e.pageSize;
    this.load();
  }

  get allSelected(): boolean {
    return this.rows.length > 0 && this.rows.every((r) => this.selection.isSelected(r.id));
  }

  toggleAll(): void {
    this.allSelected ? this.selection.clear() : this.rows.forEach((r) => this.selection.select(r.id));
  }

  bulkMove(): void {
    const stage = this.moveTo;
    if (!stage || !this.selection.selected.length) return;
    askStageReason(this.dialog, stage).subscribe((r) => {
      if (!r) return;
      this.http.POST(RecruitmentController.changeStage, { applicationIds: this.selection.selected, stage, reason: r.reason, notifyCandidate: r.notify }).subscribe((res) => {
        const result: BulkResult | undefined = res.isSuccess ? res.data : res.error;
        if (result?.errors?.length) this.alert.error(res.isSuccess ? 'recruitment.applications.partlyMoved' : res.message, result.errors);
        else if (this.alert.fromResponse(res)) this.alert.success('recruitment.applications.moved', { n: result?.succeeded ?? 0 });
        this.moveTo = null;
        this.load();
      });
    });
  }
}

// =====================================================================================
//  Application details
// =====================================================================================

@Component({
  selector: 'app-rec-application-details',
  templateUrl: './application-details.component.html',
})
export class ApplicationDetailsComponent extends BaseService implements OnInit {
  id = 0;
  a?: Application;
  access?: RecAccess;
  loading = false;
  note = '';
  noteVisibility = 'RecruitmentTeam';
  /** Selected tab, kept in the url (?tab=interviews) so links from e-mails open the right tab. */
  tab = 0;

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog, private rec: RecruitmentAccessService) {
    super(injector);
  }

  ngOnInit(): void {
    // access first: the tabs (and ?tab=...) depend on it
    this.rec.access().subscribe((a) => {
      this.access = a;
      this.activatedRoute.paramMap.subscribe((p) => { this.id = +(p.get('id') ?? 0); this.load(); });
    });
  }

  private get tabNames(): string[] {
    if (this.a?.isPanelOnly) return ['profile', 'interviews', 'ai'];
    const t = ['profile', 'screening', 'interviews', 'assessments'];
    return this.hiringStage ? [...t, 'preEmployment', 'hiring', 'ai'] : [...t, 'ai'];
  }

  tabChanged(): void {
    this.router.navigate([], { queryParams: { tab: this.tabNames[this.tab] }, replaceUrl: true });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getApplication(this.id)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) { this.router.navigate(['/recruitment/applications']); return; }
      const first = !this.a;
      this.a = res.data;
      if (first) this.tab = Math.max(this.tabNames.indexOf(this.activatedRoute.snapshot.queryParamMap.get('tab') ?? 'profile'), 0);
    });
  }

  /** Batch 3 tabs (documents + employee creation) after the offer is accepted, for the recruitment team. */
  get hiringStage(): boolean { return !!this.access?.isTeam && !!this.a && !this.a.isPanelOnly && (this.a.stage === 'OfferAccepted' || this.a.stage === 'Hired'); }

  get isReasonStage(): boolean { return !!this.a && ReasonStages.includes(this.a.stage); }
  /** While an offer is prepared / sent the stage follows the offer (withdraw the offer to move it by hand). */
  get offerLive(): boolean { return !!this.a?.offerStatus && ['Draft', 'PendingApproval', 'Approved', 'Sent', 'Viewed', 'Negotiation'].includes(this.a.offerStatus); }

  /** Next pipeline stages first, then the others. */
  get forwardStages(): string[] {
    if (!this.a) return [];
    const idx = Stages.indexOf(this.a.stage as any);
    return this.a.allowedStages.filter((s) => !ReasonStages.includes(s) && Stages.indexOf(s as any) > idx);
  }
  get backStages(): string[] {
    if (!this.a) return [];
    const idx = Stages.indexOf(this.a.stage as any);
    return this.a.allowedStages.filter((s) => !ReasonStages.includes(s) && Stages.indexOf(s as any) < idx);
  }
  get nextStage(): string | undefined {
    if (this.a?.stage === 'OnHold') return this.a.previousStage ?? this.a.allowedStages[0];
    return this.forwardStages[0];
  }
  can(stage: string): boolean {
    return !!this.a?.allowedStages.includes(stage);
  }

  move(stage: string): void {
    askStageReason(this.dialog, stage).subscribe((r) => {
      if (!r) return;
      this.http.POST(RecruitmentController.changeStage, { applicationIds: [this.id], stage, reason: r.reason, notifyCandidate: r.notify }).subscribe((res) => {
        if (res.isSuccess) { this.alert.success('recruitment.applications.stageChanged'); this.load(); return; }
        this.alert.error(res.message, res.error?.errors);
      });
    });
  }

  addNote(): void {
    if (!this.note.trim()) return;
    this.http.POST(RecruitmentController.addNote(this.id), { text: this.note, visibility: this.noteVisibility }).subscribe((res) => {
      if (!this.alert.fromResponse(res, 'recruitment.applications.noteAdded')) return;
      this.note = '';
      this.load();
    });
  }
}
