import { Component, Injector, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import {
  EvalCompetency, EvalJobName, EvalPeerScope, EvalRaterRule, EvalRaterType, EvalTemplate,
  PEER_SCOPES, RATER_TYPES, peerScopeKey, raterKey,
} from '../../evaluation360.models';

const SINGLE_RATER: EvalRaterType[] = ['Self', 'Manager', 'SecondLevelManager'];

/** HR: create / edit a job template (jobs, rater groups & weights, questions). */
@Component({
  selector: 'app-e360-template-editor',
  templateUrl: './template-editor.component.html',
})
export class TemplateEditorComponent extends BaseService implements OnInit {
  model: EvalTemplate = { id: 0, name: '', description: '', isActive: true, jobNames: [], questions: [], raterRules: [] };
  competencies: EvalCompetency[] = [];
  jobs: EvalJobName[] = [];
  selectedQuestions = new Set<number>();
  jobFilter = '';
  newRaterType: EvalRaterType | null = null;
  loading = true;
  saving = false;

  readonly peerScopes = PEER_SCOPES;
  readonly raterKey = raterKey;
  readonly peerScopeKey = peerScopeKey;
  ruleColumns = ['group', 'weight', 'min', 'max', 'scope', 'jobs', 'actions'];

  constructor(public override injector: Injector, private httpService: HttpService, private alert: AlertService) {
    super(injector);
  }

  ngOnInit(): void {
    const idParam = this.activatedRoute.snapshot.paramMap.get('id');
    const id = idParam && idParam !== 'new' ? +idParam : 0;

    forkJoin([
      this.httpService.GET(Evaluation360Controller.getCompetencies, [{ key: 'activeOnly', value: 'true' }]),
      this.httpService.GET(Evaluation360Controller.getJobNames),
      id ? this.httpService.GET(Evaluation360Controller.getTemplate(id)) : of(null),
    ]).subscribe(([c, j, t]) => {
      this.loading = false;
      this.competencies = c.isSuccess ? c.data ?? [] : [];
      this.jobs = j.isSuccess ? j.data ?? [] : [];
      if (t) {
        if (!this.alert.fromResponse(t)) return;
        this.model = t.data;
        this.selectedQuestions = new Set(this.model.questions.map((q) => q.questionId));
      } else {
        // sensible default = classic 360 split
        this.model.raterRules = [
          this.rule('Self', 10),
          this.rule('Manager', 40),
          { ...this.rule('Peer', 30), minRaters: 3, maxRaters: 5, peerScope: 'SameDepartment' },
          { ...this.rule('Subordinate', 20), minRaters: 0, maxRaters: 5 },
        ];
        this.competencies.forEach((comp) => comp.questions.forEach((q) => this.selectedQuestions.add(q.id)));
      }
    });
  }

  get locked(): boolean {
    return !!this.model.isUsedInActiveCycle;
  }

  // ---------------------------------------------------------------- jobs
  get filteredJobs(): EvalJobName[] {
    const f = this.jobFilter.trim().toLowerCase();
    return f ? this.jobs.filter((j) => j.jobName.toLowerCase().includes(f)) : this.jobs;
  }

  hasJob(job: string): boolean {
    return this.model.jobNames.some((j) => j.toLowerCase() === job.toLowerCase());
  }

  toggleJob(job: string): void {
    this.model.jobNames = this.hasJob(job)
      ? this.model.jobNames.filter((j) => j.toLowerCase() !== job.toLowerCase())
      : [...this.model.jobNames, job];
  }

  jobTakenBy(j: EvalJobName): string | null {
    return j.templateId && j.templateId !== this.model.id ? j.templateName ?? '-' : null;
  }

  // ---------------------------------------------------------------- rater rules
  get totalWeight(): number {
    return this.model.raterRules.reduce((s, r) => s + (+r.weight || 0), 0);
  }

  get availableTypes(): EvalRaterType[] {
    return RATER_TYPES.filter((t) => !this.model.raterRules.some((r) => r.raterType === t));
  }

  isSingle(r: EvalRaterRule): boolean {
    return SINGLE_RATER.includes(r.raterType);
  }

  addRule(): void {
    if (!this.newRaterType) return;
    this.model.raterRules = [...this.model.raterRules, this.rule(this.newRaterType, 0)];
    this.newRaterType = null;
  }

  removeRule(r: EvalRaterRule): void {
    this.model.raterRules = this.model.raterRules.filter((x) => x !== r);
  }

  ruleJobs(r: EvalRaterRule): string {
    return (r.raterJobNames ?? []).join(', ');
  }

  setRuleJobs(r: EvalRaterRule, value: string): void {
    r.raterJobNames = value.split(',').map((x) => x.trim()).filter((x) => !!x);
  }

  setScope(r: EvalRaterRule, scope: EvalPeerScope): void {
    r.peerScope = scope;
  }

  // ---------------------------------------------------------------- questions
  toggleQuestion(id: number): void {
    this.selectedQuestions.has(id) ? this.selectedQuestions.delete(id) : this.selectedQuestions.add(id);
  }

  toggleCompetency(c: EvalCompetency, on: boolean): void {
    c.questions.forEach((q) => (on ? this.selectedQuestions.add(q.id) : this.selectedQuestions.delete(q.id)));
  }

  allSelected(c: EvalCompetency): boolean {
    return c.questions.length > 0 && c.questions.every((q) => this.selectedQuestions.has(q.id));
  }

  someSelected(c: EvalCompetency): boolean {
    return c.questions.some((q) => this.selectedQuestions.has(q.id)) && !this.allSelected(c);
  }

  // ---------------------------------------------------------------- save
  get canSave(): boolean {
    return !!this.model.name?.trim() && this.selectedQuestions.size > 0 && this.model.raterRules.length > 0 && this.totalWeight === 100;
  }

  save(): void {
    let order = 1;
    const questions: EvalTemplate['questions'] = [];
    this.competencies.forEach((c) =>
      c.questions.forEach((q) => {
        if (this.selectedQuestions.has(q.id)) questions.push({ questionId: q.id, sortOrder: order++ });
      })
    );
    // keep selected questions that are no longer active
    this.model.questions
      .filter((q) => this.selectedQuestions.has(q.questionId) && !questions.some((x) => x.questionId === q.questionId))
      .forEach((q) => questions.push({ questionId: q.questionId, sortOrder: order++ }));

    this.saving = true;
    this.httpService.POST(Evaluation360Controller.saveTemplate, { ...this.model, questions }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.back();
    });
  }

  back(): void {
    this.router.navigate(['/evaluation/admin/templates']);
  }

  private rule(type: EvalRaterType, weight: number): EvalRaterRule {
    return { raterType: type, weight, minRaters: 1, maxRaters: SINGLE_RATER.includes(type) ? 1 : 5, peerScope: null, raterJobNames: [] };
  }
}
