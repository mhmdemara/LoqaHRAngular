import { Component, inject, Injector, OnInit } from '@angular/core';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { EvalForm, EvalFormQuestion, raterKey } from '../../evaluation360.models';

/** Rater: fill / view one evaluation (rating per question + comments). */
import { NavBadgeService } from 'src/app/services/layout/nav-badge.service';

@Component({
  selector: 'app-e360-evaluation-form',
  templateUrl: './evaluation-form.component.html',
  styleUrls: ['./evaluation-form.component.scss'],
})
export class EvaluationFormComponent extends BaseService implements OnInit {
  private navBadges = inject(NavBadgeService);
  form: EvalForm | null = null;
  scale: number[] = [];
  loading = true;
  saving = false;
  showMissing = false;
  raterKey = raterKey;

  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private alert: AlertService,
    public directionService: DirectionService
  ) {
    super(injector);
  }

  ngOnInit(): void {
    const id = +(this.activatedRoute.snapshot.paramMap.get('assignmentId') ?? 0);
    this.httpService.GET(Evaluation360Controller.getForm(id)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.form = res.data;
      this.scale = Array.from({ length: this.form!.ratingScale }, (_, i) => i + 1);
    });
  }

  /** Arabic text when the UI is Arabic and a translation exists. */
  isAr(): boolean {
    return this.directionService.lang === 'ar';
  }

  get allQuestions(): EvalFormQuestion[] {
    return this.form?.competencies.flatMap((c) => c.questions) ?? [];
  }

  get answered(): number {
    return this.allQuestions.filter((q) => this.isAnswered(q)).length;
  }

  get missing(): EvalFormQuestion[] {
    return this.allQuestions.filter((q) => q.isRequired && !this.isAnswered(q));
  }

  isAnswered(q: EvalFormQuestion): boolean {
    return q.questionType === 'Rating' ? q.score != null : !!q.comment?.trim();
  }

  setScore(q: EvalFormQuestion, s: number): void {
    if (this.form?.isReadOnly) return;
    q.score = q.score === s ? null : s;
  }

  async save(submit: boolean) {
    if (!this.form) return;
    if (submit) {
      this.showMissing = true;
      if (this.missing.length) {
        this.alert.error('evaluation.form.answerRequired');
        return;
      }
      if (!(await this.alert.confirm('evaluation.form.confirmSubmit', null, 'evaluation.form.submit'))) return;
    }

    this.saving = true;
    this.httpService
      .POST(Evaluation360Controller.saveEvaluation, {
        assignmentId: this.form.assignmentId,
        overallComment: this.form.overallComment,
        submit,
        answers: this.allQuestions.map((q) => ({ questionId: q.questionId, score: q.score ?? null, comment: q.comment ?? null })),
      })
      .subscribe((res) => {
        this.saving = false;
        if (!this.alert.fromResponse(res, submit ? 'evaluation.form.submitted' : 'evaluation.form.draftSaved')) return;
        if (submit) this.navBadges.refresh();
        if (submit) this.back();
      });
  }

  back(): void {
    this.router.navigate(['/evaluation/my-evaluations']);
  }
}
