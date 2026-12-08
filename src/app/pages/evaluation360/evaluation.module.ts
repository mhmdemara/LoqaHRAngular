import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { EvaluationRoutingModule } from './evaluation-routing.module';

import { CompetenciesComponent } from './setup/competencies/competencies.component';
import { CompetencyDialogComponent } from './setup/competencies/competency-dialog.component';
import { QuestionDialogComponent } from './setup/competencies/question-dialog.component';
import { TemplatesListComponent } from './setup/templates-list/templates-list.component';
import { TemplateEditorComponent } from './setup/template-editor/template-editor.component';
import { CyclesListComponent } from './cycles/cycles-list/cycles-list.component';
import { CycleDialogComponent } from './cycles/cycles-list/cycle-dialog.component';
import { CycleDetailComponent } from './cycles/cycle-detail/cycle-detail.component';
import { MyEvaluationsComponent } from './rater/my-evaluations/my-evaluations.component';
import { EvaluationFormComponent } from './rater/evaluation-form/evaluation-form.component';
import { MyResultsComponent } from './results/my-results/my-results.component';
import { TeamResultsComponent } from './results/team-results/team-results.component';
import { ParticipantReportComponent } from './results/participant-report/participant-report.component';

@NgModule({
  declarations: [
    CompetenciesComponent,
    CompetencyDialogComponent,
    QuestionDialogComponent,
    TemplatesListComponent,
    TemplateEditorComponent,
    CyclesListComponent,
    CycleDialogComponent,
    CycleDetailComponent,
    MyEvaluationsComponent,
    EvaluationFormComponent,
    MyResultsComponent,
    TeamResultsComponent,
    ParticipantReportComponent,
  ],
  imports: [
    CommonModule,
    EvaluationRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    MaterialModule,
    SharedModule,
  ],
  providers: [DatePipe, provideNativeDateAdapter()],
})
export class EvaluationModule {}
