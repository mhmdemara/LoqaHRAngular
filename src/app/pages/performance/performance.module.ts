import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { SharedModule } from '../shared/shared.module';
import { CheckInDialogComponent, CheckInsComponent, EmployeeCompetenciesComponent } from './check-ins.component';
import { GoalDialogComponent, GoalPlanComponent, GoalProgressDialogComponent, RatePlanDialogComponent } from './goal-plan.component';
import { MyGoalsComponent, PlanPageComponent, TeamGoalsComponent } from './goals-pages.component';
import { IdpDetailDialogComponent, IdpDialogComponent, IdpViewComponent, IdpsComponent } from './idps.component';
import { PerfMeterComponent, PerfNoteDialogComponent, PerfPersonPickerComponent, PerfStatusComponent } from './perf-shared.component';
import {
  MyPipsComponent, PipCloseDialogComponent, PipDetailDialogComponent, PipDialogComponent, PipReviewDialogComponent, PipViewComponent, PipsComponent,
} from './pips.component';
import {
  CompetencyFrameworkComponent, CompetencyLevelsDialogComponent, GoalCycleDialogComponent, GoalCyclesComponent, JobProfileDialogComponent, JobProfilesComponent,
} from './setup.component';

const HR = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/**
 * Performance (phase 2 / module 1).
 *   /performance/my-goals              my goals of the cycle
 *   /performance/my-idp                my development plans
 *   /performance/my-check-ins          check-ins my manager recorded with me
 *   /performance/my-pip                my improvement plans
 *   /performance/my-competencies       my competency levels against my job
 *   /performance/team-goals            goal plans of my team (HR: everyone), ?cycleId=
 *   /performance/plan?userId&cycleId   one employee's goals (approve, review, rate)
 *   /performance/team-check-ins        check-ins I recorded, ?userId=
 *   /performance/idps                  my team's development plans
 *   /performance/pips                  improvement plans and candidates
 *   /performance/employee-competencies?userId=  levels of an employee (manager / HR assess)
 *   /performance/setup/cycles | competencies | job-profiles   (HR)
 */
const routes: Routes = [
  { path: 'my-goals', component: MyGoalsComponent },
  { path: 'my-idp', component: IdpsComponent, data: { mode: 'mine' } },
  { path: 'my-check-ins', component: CheckInsComponent, data: { mode: 'mine' } },
  { path: 'my-pip', component: MyPipsComponent },
  { path: 'my-competencies', component: EmployeeCompetenciesComponent, data: { mode: 'mine' } },
  { path: 'team-goals', component: TeamGoalsComponent },
  { path: 'plan', component: PlanPageComponent },
  { path: 'team-check-ins', component: CheckInsComponent, data: { mode: 'team' } },
  { path: 'idps', component: IdpsComponent, data: { mode: 'team' } },
  { path: 'pips', component: PipsComponent },
  { path: 'employee-competencies', component: EmployeeCompetenciesComponent, data: { mode: 'team' } },
  { path: 'setup/cycles', component: GoalCyclesComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'setup/competencies', component: CompetencyFrameworkComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'setup/job-profiles', component: JobProfilesComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: '', redirectTo: 'my-goals', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    PerfStatusComponent, PerfMeterComponent, PerfPersonPickerComponent, PerfNoteDialogComponent,
    GoalPlanComponent, GoalDialogComponent, GoalProgressDialogComponent, RatePlanDialogComponent,
    MyGoalsComponent, PlanPageComponent, TeamGoalsComponent,
    CheckInsComponent, CheckInDialogComponent, EmployeeCompetenciesComponent,
    PipsComponent, MyPipsComponent, PipViewComponent, PipDetailDialogComponent, PipDialogComponent, PipReviewDialogComponent, PipCloseDialogComponent,
    IdpsComponent, IdpViewComponent, IdpDetailDialogComponent, IdpDialogComponent,
    GoalCyclesComponent, GoalCycleDialogComponent, CompetencyFrameworkComponent, CompetencyLevelsDialogComponent, JobProfilesComponent, JobProfileDialogComponent,
  ],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, RouterModule.forChild(routes)],
})
export class PerformanceModule {}
