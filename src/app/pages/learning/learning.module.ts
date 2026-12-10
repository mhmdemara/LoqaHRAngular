import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { SharedModule } from '../shared/shared.module';
import { PerfSharedModule } from '../performance/perf-shared.module';
import { CatalogComponent, CompleteCourseDialogComponent, CourseDetailDialogComponent, CourseFeedbackDialogComponent, MyLearningComponent } from './catalog.component';
import {
  AttendanceDialogComponent, ComplianceDialogComponent, CourseDialogComponent, CoursesAdminComponent, ImportCompletionsDialogComponent, PlanDialogComponent,
  PlansAdminComponent, RecordDialogComponent, RecordsAdminComponent, SessionDialogComponent, SessionsAdminComponent,
} from './learning-admin.component';
import { EnrollDialogComponent, LicenseTableComponent, MandatoryTableComponent, RecordTableComponent, TeamLearningComponent } from './team-learning.component';

const HR = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/**
 * Learning & development (phase 2 / module 2).
 *   /learning/catalog            courses and sessions; request a seat (?course=id opens one)
 *   /learning/my-learning        my courses, mandatory courses, learning record, licenses
 *   /learning/team               my team (HR: everyone): requests, compliance, record, licenses, training needs
 *   /learning/admin/courses | sessions | plans | records   (HR)
 */
const routes: Routes = [
  { path: 'catalog', component: CatalogComponent },
  { path: 'my-learning', component: MyLearningComponent },
  { path: 'team', component: TeamLearningComponent },
  { path: 'admin/courses', component: CoursesAdminComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'admin/sessions', component: SessionsAdminComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'admin/plans', component: PlansAdminComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'admin/records', component: RecordsAdminComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: '', redirectTo: 'my-learning', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    CatalogComponent, CourseDetailDialogComponent, MyLearningComponent, CompleteCourseDialogComponent, CourseFeedbackDialogComponent,
    MandatoryTableComponent, RecordTableComponent, LicenseTableComponent, TeamLearningComponent, EnrollDialogComponent,
    CoursesAdminComponent, CourseDialogComponent, SessionsAdminComponent, SessionDialogComponent, AttendanceDialogComponent,
    PlansAdminComponent, PlanDialogComponent, ComplianceDialogComponent, RecordsAdminComponent, RecordDialogComponent, ImportCompletionsDialogComponent,
  ],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, PerfSharedModule, RouterModule.forChild(routes)],
})
export class LearningModule {}
