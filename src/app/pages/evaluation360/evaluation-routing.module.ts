import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { roleGuard } from 'src/base/guards/role.guard';
import { CompetenciesComponent } from './setup/competencies/competencies.component';
import { TemplatesListComponent } from './setup/templates-list/templates-list.component';
import { TemplateEditorComponent } from './setup/template-editor/template-editor.component';
import { CyclesListComponent } from './cycles/cycles-list/cycles-list.component';
import { CycleDetailComponent } from './cycles/cycle-detail/cycle-detail.component';
import { MyEvaluationsComponent } from './rater/my-evaluations/my-evaluations.component';
import { EvaluationFormComponent } from './rater/evaluation-form/evaluation-form.component';
import { MyResultsComponent } from './results/my-results/my-results.component';
import { TeamResultsComponent } from './results/team-results/team-results.component';
import { ParticipantReportComponent } from './results/participant-report/participant-report.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'my-evaluations' },

  // any employee
  { path: 'my-evaluations', component: MyEvaluationsComponent },
  { path: 'evaluate/:assignmentId', component: EvaluationFormComponent },
  { path: 'my-results', component: MyResultsComponent },
  { path: 'team', component: TeamResultsComponent },
  { path: 'report/:participantId', component: ParticipantReportComponent },

  // HR / admin
  {
    path: 'admin',
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.Admin, RolesEnum.HR] },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'cycles' },
      { path: 'competencies', component: CompetenciesComponent },
      { path: 'templates', component: TemplatesListComponent },
      { path: 'templates/:id', component: TemplateEditorComponent },
      { path: 'cycles', component: CyclesListComponent },
      { path: 'cycles/:id', component: CycleDetailComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class EvaluationRoutingModule {}
