import { WorkflowAnalyticsComponent } from './workflow-analytics/workflow-analytics.component';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { SystemRoutingModule } from './system-routing.module';
import { AuditLogComponent } from './audit-log/audit-log.component';
import { BackgroundJobsComponent } from './background-jobs/background-jobs.component';

@NgModule({
  declarations: [AuditLogComponent, BackgroundJobsComponent, WorkflowAnalyticsComponent],
  imports: [CommonModule, SystemRoutingModule, FormsModule, ReactiveFormsModule, TranslateModule, MaterialModule, SharedModule],
})
export class SystemModule {}
