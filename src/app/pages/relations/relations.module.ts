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
import { CaseDetailComponent, CasesComponent, DecideDialogComponent, InvestigationDialogComponent, ReportCaseDialogComponent, SessionDialogComponent } from './cases.component';
import { ColleagueSearchComponent, ErPenaltyComponent, ErStatusComponent, LetterDialogComponent, SignDialogComponent } from './er-shared.component';
import {
  AppealDecisionDialogComponent, ComplaintsComponent, ErSetupComponent, EscalateDialogComponent, HandleComplaintDialogComponent, IssueLetterDialogComponent,
  LettersComponent, PenaltiesComponent, PoliciesComponent, PolicyAcksDialogComponent, PolicyDialogComponent, TemplateDialogComponent, ViolationDialogComponent,
} from './hr-pages.component';
import { ComplaintDialogComponent, MyRelationsComponent, PolicyReadDialogComponent } from './my-relations.component';

const HR = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/**
 * Employee relations (phase 2 / module 4).
 *   /relations/mine            my letters (sign), investigations (answer), penalties (appeal), policies (acknowledge), complaints
 *   /relations/cases[/:id]     cases: HR all, investigators theirs, managers their reports
 *   /relations/penalties       HR: penalties, appeals, payroll deductions; managers: the team's active penalties
 *   /relations/complaints | policies | letters | setup   (HR)
 */
const routes: Routes = [
  { path: 'mine', component: MyRelationsComponent },
  { path: 'cases', component: CasesComponent },
  { path: 'cases/:id', component: CaseDetailComponent },
  { path: 'penalties', component: PenaltiesComponent },
  { path: 'complaints', component: ComplaintsComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'policies', component: PoliciesComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'letters', component: LettersComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'setup', component: ErSetupComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: '', redirectTo: 'mine', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    ErStatusComponent, ErPenaltyComponent, SignDialogComponent, LetterDialogComponent, ColleagueSearchComponent,
    CasesComponent, ReportCaseDialogComponent, CaseDetailComponent, InvestigationDialogComponent, SessionDialogComponent, DecideDialogComponent,
    PenaltiesComponent, AppealDecisionDialogComponent, ComplaintsComponent, HandleComplaintDialogComponent, EscalateDialogComponent,
    PoliciesComponent, PolicyDialogComponent, PolicyAcksDialogComponent, LettersComponent, IssueLetterDialogComponent,
    ErSetupComponent, ViolationDialogComponent, TemplateDialogComponent,
    MyRelationsComponent, PolicyReadDialogComponent, ComplaintDialogComponent,
  ],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, PerfSharedModule, RouterModule.forChild(routes)],
})
export class RelationsModule {}
