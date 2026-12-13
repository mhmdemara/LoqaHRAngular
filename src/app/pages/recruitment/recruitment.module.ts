import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { RecruitmentCommonModule } from './common/recruitment-common';
import { RecruitmentRoutingModule } from './recruitment-routing.module';
import { RecAiJdDialogComponent, RecAiNoticeComponent, RecAiPanelComponent, RecAiRankingComponent, RecAiSetupComponent } from './ai/ai.components';
import { RecFilesComponent } from './shared/rec-files.component';
import { PlansListComponent } from './plans/plans-list.component';
import { PlanEditorComponent } from './plans/plan-editor.component';
import { RequisitionsListComponent } from './requisitions/requisitions-list.component';
import { RequisitionFormComponent } from './requisitions/requisition-form.component';
import { RequisitionDetailsComponent } from './requisitions/requisition-details.component';
import { OpeningsListComponent } from './openings/openings-list.component';
import { OpeningFormComponent } from './openings/opening-form.component';
import { OpeningDetailsComponent } from './openings/opening-details.component';
import { AddApplicationDialogComponent, CandidateDetailsComponent, CandidateEditComponent, CandidatesListComponent } from './candidates/candidates.component';
import { CandidateViewComponent } from './candidates/candidate-view.component';
import { ApplicationDetailsComponent, ApplicationsListComponent } from './applications/applications.component';
import { ScreeningPanelComponent } from './applications/screening-panel.component';
import { ScreeningTemplateDialogComponent, ScreeningTemplatesComponent } from './setup/screening-templates.component';
import { OfferTemplatesComponent } from './setup/offer-templates.component';
import { EvaluationFormComponent, InterviewsPanelComponent, MyInterviewsComponent, ScheduleInterviewDialogComponent } from './interviews/interviews.component';
import { AssessmentDialogComponent, AssessmentsPanelComponent } from './interviews/assessments.component';
import { RecommendDialogComponent, SelectionBoardComponent } from './selection/selection-board.component';
import { OfferDetailsComponent, OffersListComponent } from './offers/offers.component';
import { NgApexchartsModule } from 'ng-apexcharts';
import {
  AddPreItemDialogComponent, EmployeeNumberDialogComponent, HiringListComponent, HiringPanelComponent, PreEmploymentPanelComponent, ReviewItemDialogComponent,
} from './hiring/hiring.component';
import {
  AddTaskDialogComponent, MyOnboardingTasksComponent, OnboardingPlanComponent, OnboardingPlansComponent, ReassignDialogComponent, TaskUpdateDialogComponent,
} from './onboarding/onboarding.component';
import {
  MessageTemplatesComponent, OnboardingSetupComponent, OnboardingTemplateDialogComponent, PreEmploymentTemplatesComponent, PreTemplateDialogComponent,
} from './setup/hiring-setup.component';
import { TalentPoolComponent } from './talent/talent-pool.component';
import { RecruitmentDashboardComponent } from './reports/recruitment-dashboard.component';

@NgModule({
  declarations: [
    RecFilesComponent,
    RecAiNoticeComponent,
    RecAiPanelComponent,
    RecAiRankingComponent,
    RecAiJdDialogComponent,
    RecAiSetupComponent,
    PlansListComponent,
    PlanEditorComponent,
    RequisitionsListComponent,
    RequisitionFormComponent,
    RequisitionDetailsComponent,
    OpeningsListComponent,
    OpeningFormComponent,
    OpeningDetailsComponent,
    CandidatesListComponent,
    CandidateEditComponent,
    CandidateDetailsComponent,
    CandidateViewComponent,
    AddApplicationDialogComponent,
    ApplicationsListComponent,
    ApplicationDetailsComponent,
    // batch 2
    ScreeningPanelComponent,
    ScreeningTemplatesComponent,
    ScreeningTemplateDialogComponent,
    OfferTemplatesComponent,
    InterviewsPanelComponent,
    ScheduleInterviewDialogComponent,
    MyInterviewsComponent,
    EvaluationFormComponent,
    AssessmentsPanelComponent,
    AssessmentDialogComponent,
    SelectionBoardComponent,
    RecommendDialogComponent,
    OffersListComponent,
    OfferDetailsComponent,
    // batch 3
    PreEmploymentPanelComponent,
    ReviewItemDialogComponent,
    AddPreItemDialogComponent,
    HiringPanelComponent,
    EmployeeNumberDialogComponent,
    HiringListComponent,
    OnboardingPlansComponent,
    OnboardingPlanComponent,
    MyOnboardingTasksComponent,
    TaskUpdateDialogComponent,
    ReassignDialogComponent,
    AddTaskDialogComponent,
    PreEmploymentTemplatesComponent,
    PreTemplateDialogComponent,
    OnboardingSetupComponent,
    OnboardingTemplateDialogComponent,
    MessageTemplatesComponent,
    TalentPoolComponent,
    RecruitmentDashboardComponent,
  ],
  imports: [
    CommonModule,
    RecruitmentRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    MaterialModule,
    SharedModule,
    RecruitmentCommonModule,
    NgApexchartsModule,
  ],
  providers: [DatePipe, provideNativeDateAdapter()],
})
export class RecruitmentModule {}
