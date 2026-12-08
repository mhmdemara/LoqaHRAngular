import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Observable } from 'rxjs';
import { EvalCompetency, EvalQuestion } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** HR: competencies (question groups) and their questions. */
@Component({
  selector: 'app-e360-competencies',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './competencies.component.html',
})
export class CompetenciesComponent implements OnInit {
  competencies: EvalCompetency[] = [];
  loading = false;
  error?: Eval360Error;
  info?: string;

  editingCompetency: Partial<EvalCompetency> | null = null;
  editingQuestion: Partial<EvalQuestion> | null = null;

  constructor(private api: Evaluation360Service) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.api.getCompetencies(false).subscribe({
      next: d => { this.competencies = d; this.loading = false; },
      error: e => { this.error = e; this.loading = false; },
    });
  }

  newCompetency(): void {
    this.editingQuestion = null;
    this.editingCompetency = { id: 0, name: '', nameAr: '', description: '', sortOrder: this.competencies.length + 1, isActive: true };
  }

  editCompetency(c: EvalCompetency): void {
    this.editingQuestion = null;
    this.editingCompetency = { ...c };
  }

  saveCompetency(): void {
    if (!this.editingCompetency?.name?.trim()) return;
    this.run(this.api.saveCompetency(this.editingCompetency), 'Competency saved', () => (this.editingCompetency = null));
  }

  deleteCompetency(c: EvalCompetency): void {
    if (!confirm(`Delete competency "${c.name}" and its questions?`)) return;
    this.run(this.api.deleteCompetency(c.id));
  }

  newQuestion(c: EvalCompetency): void {
    this.editingCompetency = null;
    this.editingQuestion = {
      id: 0, competencyId: c.id, text: '', textAr: '', questionType: 'Rating',
      isRequired: true, sortOrder: c.questions.length + 1, isActive: true,
    };
  }

  editQuestion(q: EvalQuestion): void {
    this.editingCompetency = null;
    this.editingQuestion = { ...q };
  }

  saveQuestion(): void {
    if (!this.editingQuestion?.text?.trim()) return;
    this.run(this.api.saveQuestion(this.editingQuestion), 'Question saved', () => (this.editingQuestion = null));
  }

  deleteQuestion(q: EvalQuestion): void {
    if (!confirm('Delete this question?')) return;
    this.run(this.api.deleteQuestion(q.id));
  }

  private run(obs: Observable<unknown>, okMessage?: string, after?: () => void): void {
    this.error = undefined;
    this.info = undefined;
    obs.subscribe({
      next: r => {
        this.info = typeof r === 'string' ? r : okMessage;
        after?.();
        this.load();
      },
      error: e => (this.error = e),
    });
  }
}
