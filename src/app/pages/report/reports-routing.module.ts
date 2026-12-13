import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { LeaveBalanceAllComponent } from './leave-balance-list/leave-balance-all.component';
import { RepBiKeysComponent } from './analytics/bi-keys.component';
import { RepBuilderComponent, RepSavedComponent } from './analytics/builder.component';
import {
  RepHubComponent, RepLearningTalentComponent, RepNitaqatComponent, RepOverviewComponent, RepPayrollComponent, RepTurnoverComponent,
} from './analytics/standard-reports.component';
import { RepWorkforceComponent } from './analytics/workforce.component';

const HR = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];
const hr = { canActivate: [roleGuard], data: { roles: HR } };

/**
 * Reports (phase 3, HR):
 *   /reports                  hub
 *   /reports/overview         headcount and workforce profile
 *   /reports/turnover         hires, separations and turnover rates
 *   /reports/nitaqat          Saudization ratio and band (Nitaqat)
 *   /reports/workforce        nationality / disability data for Nitaqat (edit, Excel import)
 *   /reports/payroll          salary structure
 *   /reports/learning-talent  training and talent indicators
 *   /reports/builder[/:id]    custom report builder
 *   /reports/saved            saved reports
 *   /reports/power-bi         Power BI feed keys
 */
const routes: Routes = [
  { path: 'leave-balance', component: LeaveBalanceAllComponent },
  { path: 'overview', component: RepOverviewComponent, ...hr },
  { path: 'turnover', component: RepTurnoverComponent, ...hr },
  { path: 'nitaqat', component: RepNitaqatComponent, ...hr },
  { path: 'workforce', component: RepWorkforceComponent, ...hr },
  { path: 'payroll', component: RepPayrollComponent, ...hr },
  { path: 'learning-talent', component: RepLearningTalentComponent, ...hr },
  { path: 'builder', component: RepBuilderComponent, ...hr },
  { path: 'builder/:id', component: RepBuilderComponent, ...hr },
  { path: 'saved', component: RepSavedComponent, ...hr },
  { path: 'power-bi', component: RepBiKeysComponent, ...hr },
  { path: '', component: RepHubComponent, ...hr },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportsRoutingModule {}
