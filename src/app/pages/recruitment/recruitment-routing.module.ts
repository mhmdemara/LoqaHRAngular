import { RecAiRankingComponent, RecAiSetupComponent } from './ai/ai.components';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { roleGuard } from 'src/base/guards/role.guard';
import { PlansListComponent } from './plans/plans-list.component';
import { PlanEditorComponent } from './plans/plan-editor.component';
import { RequisitionsListComponent } from './requisitions/requisitions-list.component';
import { RequisitionFormComponent } from './requisitions/requisition-form.component';
import { RequisitionDetailsComponent } from './requisitions/requisition-details.component';
import { OpeningsListComponent } from './openings/openings-list.component';
import { OpeningFormComponent } from './openings/opening-form.component';
import { OpeningDetailsComponent } from './openings/opening-details.component';
import { CandidateDetailsComponent, CandidateEditComponent, CandidatesListComponent } from './candidates/candidates.component';
import { ApplicationDetailsComponent, ApplicationsListComponent } from './applications/applications.component';
import { ScreeningTemplatesComponent } from './setup/screening-templates.component';
import { OfferTemplatesComponent } from './setup/offer-templates.component';
import { EvaluationFormComponent, MyInterviewsComponent } from './interviews/interviews.component';
import { SelectionBoardComponent } from './selection/selection-board.component';
import { OfferDetailsComponent, OffersListComponent } from './offers/offers.component';
import { HiringListComponent } from './hiring/hiring.component';
import { MyOnboardingTasksComponent, OnboardingPlanComponent, OnboardingPlansComponent } from './onboarding/onboarding.component';
import { MessageTemplatesComponent, OnboardingSetupComponent, PreEmploymentTemplatesComponent } from './setup/hiring-setup.component';
import { TalentPoolComponent } from './talent/talent-pool.component';
import { RecruitmentDashboardComponent } from './reports/recruitment-dashboard.component';

const HR = { roles: [RolesEnum.Admin, RolesEnum.HR] };
const TEAM = { roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.Recruiter] };

/**
 * /recruitment/... (internal). Screens are also protected by the API (scope per user);
 * the guards only hide screens a user can not use.
 */
const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'requisitions' },

  // managers + recruitment team
  { path: 'requisitions', component: RequisitionsListComponent },
  { path: 'requisitions/new', component: RequisitionFormComponent },
  { path: 'requisitions/:id', component: RequisitionDetailsComponent },
  { path: 'requisitions/:id/edit', component: RequisitionFormComponent },

  // hiring managers see their openings / applications read only
  { path: 'openings', component: OpeningsListComponent },
  { path: 'openings/new', component: OpeningFormComponent, canActivate: [roleGuard], data: TEAM },
  { path: 'openings/:id', component: OpeningDetailsComponent },
  { path: 'openings/:id/edit', component: OpeningFormComponent, canActivate: [roleGuard], data: TEAM },
  { path: 'openings/:id/selection', component: SelectionBoardComponent },
  { path: 'openings/:id/ai', component: RecAiRankingComponent },
  { path: 'applications', component: ApplicationsListComponent },
  { path: 'applications/:id', component: ApplicationDetailsComponent },
  { path: 'offers', component: OffersListComponent },
  { path: 'offers/:id', component: OfferDetailsComponent },

  // any employee on an interview panel
  { path: 'my-interviews', component: MyInterviewsComponent },
  { path: 'interviews/:id/evaluate', component: EvaluationFormComponent },
  { path: 'my-onboarding-tasks', component: MyOnboardingTasksComponent },
  // HR / recruitment team + managers of the new employees (scope in the API)
  { path: 'dashboard', component: RecruitmentDashboardComponent },
  { path: 'onboarding', component: OnboardingPlansComponent },
  { path: 'onboarding/:id', component: OnboardingPlanComponent },
  { path: 'hiring', component: HiringListComponent, canActivate: [roleGuard], data: TEAM },
  { path: 'talent', component: TalentPoolComponent, canActivate: [roleGuard], data: TEAM },

  // recruitment team
  { path: 'candidates', component: CandidatesListComponent, canActivate: [roleGuard], data: TEAM },
  { path: 'candidates/new', component: CandidateEditComponent, canActivate: [roleGuard], data: TEAM },
  { path: 'candidates/:id', component: CandidateDetailsComponent },
  { path: 'candidates/:id/edit', component: CandidateEditComponent, canActivate: [roleGuard], data: TEAM },

  // HR
  { path: 'plans', component: PlansListComponent, canActivate: [roleGuard], data: HR },
  { path: 'plans/new', component: PlanEditorComponent, canActivate: [roleGuard], data: HR },
  { path: 'plans/:id', component: PlanEditorComponent, canActivate: [roleGuard], data: HR },
  { path: 'setup/screening', component: ScreeningTemplatesComponent, canActivate: [roleGuard], data: HR },
  { path: 'setup/offer-templates', component: OfferTemplatesComponent, canActivate: [roleGuard], data: HR },
  { path: 'setup/pre-employment', component: PreEmploymentTemplatesComponent, canActivate: [roleGuard], data: HR },
  { path: 'setup/onboarding', component: OnboardingSetupComponent, canActivate: [roleGuard], data: HR },
  { path: 'setup/messages', component: MessageTemplatesComponent, canActivate: [roleGuard], data: HR },
  { path: 'setup/ai', component: RecAiSetupComponent, canActivate: [roleGuard], data: HR },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RecruitmentRoutingModule {}
