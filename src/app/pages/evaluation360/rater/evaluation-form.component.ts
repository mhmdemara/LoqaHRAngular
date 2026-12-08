import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EvalForm, EvalFormQuestion, raterLabel } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** Rater: fill / view one evaluation (rating scale per question + comments). */
@Component({
  selector: 'app-e360-evaluation-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './evaluation-form.component.html',
  styleUrls: ['./evaluation-form.component.scss'],
})
export class EvaluationFormComponent implements OnInit {
  form?: EvalForm;
  scale: number[] = [];
  error?: Eval360Error;
  info?: string;
  saving = false;
  showMissing = false;
  label = raterLabel;

  constructor(private api: Evaluation360Service, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    const id = +(this.route.snapshot.paramMap.get('assignmentId') ?? 0);
    this.api.getForm(id).subscribe({
      next: f => {
        this.form = f;
        this.scale = Array.from({ length: f.ratingScale }, (_, i) => i + 1);
      },
      error: e => (this.error = e),
    });
  }

  get allQuestions(): EvalFormQuestion[] { return this.form?.competencies.flatMap(c => c.questions) ?? []; }

  get answered(): number { return this.allQuestions.filter(q => this.isAnswered(q)).length; }

  get missing(): EvalFormQuestion[] { return this.allQuestions.filter(q => q.isRequired && !this.isAnswered(q)); }

  isAnswered(q: EvalFormQuestion): boolean {
    return q.questionType === 'Rating' ? q.score != null : !!q.comment?.trim();
  }

  setScore(q: EvalFormQuestion, s: number): void {
    if (this.form?.isReadOnly) return;
    q.score = q.score === s ? null : s;
  }

  scaleHint(s: number): string {
    const max = this.scale.length;
    if (s === 1) return 'Needs significant improvement';
    if (s === max) return 'Outstanding';
    if (s === Math.ceil(max / 2)) return 'Meets expectations';
    return '';
  }

  save(submit: boolean): void {
    if (!this.form) return;
    if (submit) {
      this.showMissing = true;
      if (this.missing.length) {
        this.error = { message: `Please answer the ${this.missing.length} required question(s) highlighted below.` };
        return;
      }
      if (!confirm('Submit your evaluation? You will not be able to change it afterwards.')) return;
    }

    this.saving = true;
    this.error = undefined;
    this.info = undefined;
    this.api.saveEvaluation({
      assignmentId: this.form.assignmentId,
      overallComment: this.form.overallComment,
      submit,
      answers: this.allQuestions.map(q => ({ questionId: q.questionId, score: q.score ?? null, comment: q.comment ?? null })),
    }).subscribe({
      next: m => {
        this.saving = false;
        if (submit) this.router.navigate(['../../my-evaluations'], { relativeTo: this.route });
        else this.info = m;
      },
      error: e => { this.saving = false; this.error = e; },
    });
  }
}
