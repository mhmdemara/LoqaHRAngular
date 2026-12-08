import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AuditLogComponent } from './audit-log/audit-log.component';
import { BackgroundJobsComponent } from './background-jobs/background-jobs.component';
import { WorkflowAnalyticsComponent } from './workflow-analytics/workflow-analytics.component';

/** /system/audit-log (admin, hr, platform admin) · /system/background-jobs (platform admin) */
const routes: Routes = [
  {
    path: 'audit-log',
    component: AuditLogComponent,
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin] },
  },
  {
    path: 'workflow-analytics',
    component: WorkflowAnalyticsComponent,
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin] },
  },
  {
    path: 'background-jobs',
    component: BackgroundJobsComponent,
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.SuperAdmin] },
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SystemRoutingModule {}
