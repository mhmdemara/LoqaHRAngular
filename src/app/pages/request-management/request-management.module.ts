import { LOCALE_ID, NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { RequestManagementRoutingModule } from './request-management-routing.module';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { PendingRequestsForActionComponent } from './pending-requests-for-action/pending-requests-for-action.component';
import { RequestDetailsComponent } from './request-details/request-details.component';
import { MatTabsModule } from '@angular/material/tabs';
import { ActionCommentDialogComponent } from './action-comment-dialog/action-comment-dialog.component';
import { SharedModule } from '../shared/shared.module';
import { ApprovedRequestsComponent } from './approved-requests/approved-requests.component';
import { AllPendingRequestsComponent } from './all-pending-requests/all-pending-requests.component';
import { InactiveRequestsComponent } from './inactive-pending-requests/inactive-requests.component';
import { ApprovalSharedModule } from './approval-shared/approval-shared';


@NgModule({
  declarations: [
    PendingRequestsForActionComponent,
    ApprovedRequestsComponent,
    RequestDetailsComponent,
    ActionCommentDialogComponent,
    InactiveRequestsComponent,
    AllPendingRequestsComponent
  ],
  imports: [
    CommonModule,
    RequestManagementRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    TranslateModule,
    MaterialModule,
    MatIconModule,
    MatMenuModule,
    MatCardModule,
    MatDialogModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatTabsModule,
    SharedModule,
    ApprovalSharedModule
  ],
  providers: [
    {
      provide: LOCALE_ID,
      deps: [DirectionService],
      useFactory: (langService: DirectionService) => langService.lang,
    },
    DatePipe,
  ],
})
export class RequestManagementModule {}
