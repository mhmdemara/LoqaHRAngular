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
import { CareerPathsComponent, MyCareerComponent, OpportunitiesComponent, PathDialogComponent } from './career.component';
import { NominateDialogComponent, PositionDialogComponent, SuccessionComponent } from './succession.component';
import { KeyTalentComponent, RatingDialogComponent, ReviewDialogComponent, TalentGridComponent, TalentReviewsComponent } from './talent-reviews.component';

const HR = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/**
 * Talent management (phase 2 / module 3).
 *   /talent/reviews            talent reviews (HR runs them, managers rate their team)
 *   /talent/reviews/:id        9-box grid, manager input and calibration
 *   /talent/key-talent         key talent (my team; HR everyone)
 *   /talent/succession         critical positions and successors
 *   /talent/career             my career path; /talent/employee-career?employee=id (team / HR)
 *   /talent/opportunities      internal openings, my internal applications
 *   /talent/admin/paths        career paths setup (HR)
 */
const routes: Routes = [
  { path: 'reviews', component: TalentReviewsComponent },
  { path: 'reviews/:id', component: TalentGridComponent },
  { path: 'key-talent', component: KeyTalentComponent },
  { path: 'succession', component: SuccessionComponent },
  { path: 'career', component: MyCareerComponent },
  { path: 'employee-career', component: MyCareerComponent },
  { path: 'opportunities', component: OpportunitiesComponent },
  { path: 'admin/paths', component: CareerPathsComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: '', redirectTo: 'career', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    TalentReviewsComponent, ReviewDialogComponent, TalentGridComponent, RatingDialogComponent, KeyTalentComponent,
    SuccessionComponent, PositionDialogComponent, NominateDialogComponent,
    MyCareerComponent, OpportunitiesComponent, CareerPathsComponent, PathDialogComponent,
  ],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, PerfSharedModule, RouterModule.forChild(routes)],
})
export class TalentModule {}
