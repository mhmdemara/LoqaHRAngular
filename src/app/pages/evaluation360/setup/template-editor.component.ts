import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import {
  EvalCompetency, EvalJobName, EvalPeerScope, EvalRaterRule, EvalRaterType, EvalTemplate,
  PEER_SCOPES, PEER_SCOPE_LABELS, RATER_TYPES, raterLabel,
} from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

const SINGLE_RATER: EvalRaterType[] = ['Self', 'Manager', 'SecondLevelManager'];

/** HR: create / edit a job template (jobs, questions, rater groups & weights). */
@Component({
  selector: 'app-e360-template-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './template-editor.component.html',
})
export class TemplateEditorComponent implements OnInit {
  model: EvalTemplate = { id: 0, name: '', description: '', isActive: true, jobNames: [], questions: [], raterRules: [] };
  competencies: EvalCompetency[] = [];
  jobs: EvalJobName[] = [];
  selectedQuestions = new Set<number>();
  jobFilter = '';
  error?: Eval360Error;
  saving = false;

  readonly raterTypes = RATER_TYPES;
  readonly peerScopes = PEER_SCOPES;
  readonly scopeLabel = PEER_SCOPE_LABELS;
  readonly label = raterLabel;

  constructor(private api: Evaluation360Service, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = idParam && idParam !== 'new' ? +idParam : 0;

    forkJoin({
      c: this.api.getCompetencies(true),
      j: this.api.getJobNames(),
      t: id ? this.api.getTemplate(id) : of(null),
    }).subscribe({
      next: r => {
        this.competencies = r.c;
        this.jobs = r.j;
        if (r.t) {
          this.model = r.t;
          this.selectedQuestions = new Set(r.t.questions.map(q => q.questionId));
        } else {
          // sensible default: classic 360 split
          this.model.raterRules = [
            this.rule('Self', 10), this.rule('Manager', 40),
            { ...this.rule('Peer', 30), minRaters: 3, maxRaters: 5, peerScope: 'SameDepartment' },
            { ...this.rule('Subordinate', 20), minRaters: 0, maxRaters: 5 },
          ];
          this.competencies.forEach(c => c.questions.forEach(q => this.selectedQuestions.add(q.id)));
        }
      },
      error: e => (this.error = e),
    });
  }

  // ---------------------------------------------------------------- jobs
  get filteredJobs(): EvalJobName[] {
    const f = this.jobFilter.trim().toLowerCase();
    return f ? this.jobs.filter(j => j.jobName.toLowerCase().includes(f)) : this.jobs;
  }

  hasJob(job: string): boolean { return this.model.jobNames.some(j => j.toLowerCase() === job.toLowerCase()); }

  toggleJob(job: string): void {
    this.model.jobNames = this.hasJob(job)
      ? this.model.jobNames.filter(j => j.toLowerCase() !== job.toLowerCase())
      : [...this.model.jobNames, job];
  }

  jobTakenBy(j: EvalJobName): string | null {
    return j.templateId && j.templateId !== this.model.id ? j.templateName ?? 'another template' : null;
  }

  // ---------------------------------------------------------------- questions
  toggleQuestion(id: number): void {
    this.selectedQuestions.has(id) ? this.selectedQuestions.delete(id) : this.selectedQuestions.add(id);
  }

  toggleCompetency(c: EvalCompetency, on: boolean): void {
    c.questions.forEach(q => (on ? this.selectedQuestions.add(q.id) : this.selectedQuestions.delete(q.id)));
  }

  allSelected(c: EvalCompetency): boolean { return c.questions.length > 0 && c.questions.every(q => this.selectedQuestions.has(q.id)); }

  // ---------------------------------------------------------------- rater rules
  get totalWeight(): number { return this.model.raterRules.reduce((s, r) => s + (+r.weight || 0), 0); }

  get availableTypes(): EvalRaterType[] { return this.raterTypes.filter(t => !this.model.raterRules.some(r => r.raterType === t)); }

  addRule(type: EvalRaterType): void {
    if (!type) return;
    this.model.raterRules = [...this.model.raterRules, this.rule(type, 0)];
  }

  removeRule(r: EvalRaterRule): void { this.model.raterRules = this.model.raterRules.filter(x => x !== r); }

  isSingle(r: EvalRaterRule): boolean { return SINGLE_RATER.includes(r.raterType); }

  ruleJobs(r: EvalRaterRule): string { return (r.raterJobNames ?? []).join(', '); }

  setRuleJobs(r: EvalRaterRule, value: string): void {
    r.raterJobNames = value.split(',').map(x => x.trim()).filter(x => !!x);
  }

  setScope(r: EvalRaterRule, scope: EvalPeerScope): void { r.peerScope = scope; }

  // ---------------------------------------------------------------- save
  get canSave(): boolean {
    return !!this.model.name.trim() && this.selectedQuestions.size > 0 && this.model.raterRules.length > 0 && this.totalWeight === 100;
  }

  save(): void {
    this.error = undefined;
    this.saving = true;

    let order = 1;
    const questions: EvalTemplate['questions'] = [];
    this.competencies.forEach(c => c.questions.forEach(q => {
      if (this.selectedQuestions.has(q.id)) questions.push({ questionId: q.id, sortOrder: order++ });
    }));
    // keep questions that are selected but now inactive (not listed in active competencies)
    this.model.questions
      .filter(q => this.selectedQuestions.has(q.questionId) && !questions.some(x => x.questionId === q.questionId))
      .forEach(q => questions.push({ questionId: q.questionId, sortOrder: order++ }));

    const payload: EvalTemplate = { ...this.model, questions };
    this.api.saveTemplate(payload).subscribe({
      next: () => { this.saving = false; this.router.navigate(['../'], { relativeTo: this.route }); },
      error: e => { this.saving = false; this.error = e; },
    });
  }

  private rule(type: EvalRaterType, weight: number): EvalRaterRule {
    return { raterType: type, weight, minRaters: 1, maxRaters: SINGLE_RATER.includes(type) ? 1 : 5, peerScope: null, raterJobNames: [] };
  }
}
