import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { EvalCompetency, EvalQuestion } from '../../evaluation360.models';
import { CompetencyDialogComponent } from './competency-dialog.component';
import { QuestionDialogComponent } from './question-dialog.component';

/** HR: question bank - competencies and their questions. */
@Component({
  selector: 'app-e360-competencies',
  templateUrl: './competencies.component.html',
})
export class CompetenciesComponent extends BaseService implements OnInit {
  competencies: EvalCompetency[] = [];
  loading = false;
  questionColumns = ['order', 'text', 'type', 'required', 'actions'];

  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private alert: AlertService,
    private dialog: MatDialog
  ) {
    super(injector);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.httpService.GET(Evaluation360Controller.getCompetencies).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.competencies = res.data ?? [];
    });
  }

  editCompetency(c?: EvalCompetency): void {
    this.dialog
      .open(CompetencyDialogComponent, { width: '560px', maxWidth: '95vw', data: c ?? { sortOrder: this.competencies.length + 1 } })
      .afterClosed()
      .subscribe((model) => {
        if (!model) return;
        this.httpService.POST(Evaluation360Controller.saveCompetency, model).subscribe((res) => {
          if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.load();
        });
      });
  }

  editQuestion(c: EvalCompetency, q?: EvalQuestion): void {
    this.dialog
      .open(QuestionDialogComponent, {
        width: '640px',
        maxWidth: '95vw',
        data: { question: q ?? { competencyId: c.id, sortOrder: c.questions.length + 1 }, competencies: this.competencies },
      })
      .afterClosed()
      .subscribe((model) => {
        if (!model) return;
        this.httpService.POST(Evaluation360Controller.saveQuestion, model).subscribe((res) => {
          if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.load();
        });
      });
  }

  async deleteCompetency(c: EvalCompetency) {
    if (!(await this.alert.confirm('evaluation.competencies.confirmDeleteCompetency', { name: c.name }, 'actions.delete', true))) return;
    this.httpService.POST(Evaluation360Controller.deleteCompetency(c.id)).subscribe((res) => {
      if (this.alert.fromResponse(res)) {
        this.alert.success(res.message);
        this.load();
      }
    });
  }

  async deleteQuestion(q: EvalQuestion) {
    if (!(await this.alert.confirm('evaluation.competencies.confirmDeleteQuestion', null, 'actions.delete', true))) return;
    this.httpService.POST(Evaluation360Controller.deleteQuestion(q.id)).subscribe((res) => {
      if (this.alert.fromResponse(res)) {
        this.alert.success(res.message);
        this.load();
      }
    });
  }
}
