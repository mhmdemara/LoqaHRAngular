import { ApprovalSharedModule } from '../request-management/approval-shared/approval-shared';
import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { EssRequestsRoutingModule } from './ess-requests-routing.module';
import { RequestsPageComponent } from './requests-page.component';
import { RequestFormDialogComponent } from './request-form-dialog.component';

/**
 * Self-service requests (leave, business trip, exit & re-entry, resignation, clearance,
 * permission, introduction letter) for employees, and the HR view of the same requests.
 * Add a new request type in ess-requests.config.ts - no new screen needed.
 */
@NgModule({
  declarations: [RequestsPageComponent, RequestFormDialogComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    MaterialModule,
    TablerIconsModule,
    SharedModule,
    ApprovalSharedModule,
    EssRequestsRoutingModule,
  ],
  // dates shown as dd/MM/yyyy, like the request lists
  providers: [DatePipe, provideNativeDateAdapter(), { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }],
})
export class EssRequestsModule {}
