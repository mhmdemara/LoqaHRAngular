import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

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
import { ResignationRequestsAllComponent } from './resignation-requests-list/resignation-requests-all.component';
import { HRRequestsRoutingModule } from './hr-requests-routing.module';
import { PermissionRequestsAllComponent } from './permission-requests-list/permission-requests-all.component';
import { TrainingRequestsAllComponent } from './training-requests-list/training-requests-all.component';
import { TravelRequestsAllComponent } from './travel-requests-list/travel-requests-all.component';
import { LeaveRequestsAllComponent } from './leave-requests-list/leave-requests-all.component';
import { ReentryVisaAllComponent } from './reentry-visa-list/reentry-visa-all.component';
import { ClearanceRequestsAllComponent } from './clearance-requests-list/clearance-requests-all.component';
import { BankInstallationAllComponent } from './bank-installation-list/bank-installation-all.component';
import { LetterRequestsAllComponent } from './letter-requests-list/letter-requests-all.component';
import { LeaveRequestDetailsComponent } from './leave-requests-list/leave-request-details/leave-request-details.component';
import { SharedModule } from "../shared/shared.module";
import { ClearanceRequestDetailsComponent } from './clearance-requests-list/clearance-request-details/clearance-request-details.component';
import { ApprovalSharedModule } from '../request-management/approval-shared/approval-shared';
import { RouterModule } from '@angular/router';
import { ReentryVisaRequestDetailsComponent } from './reentry-visa-list/reentry-visa-request-details/reentry-visa-request-details.component';
import { ResignationRequestDetailsComponent } from './resignation-requests-list/resignation-request-details/resignation-request-details.component';
import { TravelRequestDetailsComponent } from './travel-requests-list/travel-request-details/travel-request-details.component';
import { PermissionRequestDetailsComponent } from './permission-requests-list/permission-request-details/permission-request-details.component';
import { TransferWorkerRequestsListComponent } from './transfer-worker-requests-list/transfer-worker-requests-list.component';
import { TransferWorkerRequestDetailsComponent } from './transfer-worker-requests-list/transfer-worker-request-details/transfer-worker-request-details.component';
import { ExpensesRequestsListComponent } from './expenses-requests-list/expenses-requests-list.component';
import { ExpensesRequestDetailsComponent } from './expenses-requests-list/expenses-request-details/expenses-request-details.component';

@NgModule({
  declarations: [
    ResignationRequestsAllComponent,
    PermissionRequestsAllComponent,
    TravelRequestsAllComponent,
    LeaveRequestsAllComponent,
    ReentryVisaAllComponent,
    ClearanceRequestsAllComponent,
    BankInstallationAllComponent,
    LetterRequestsAllComponent,
    TrainingRequestsAllComponent,
    LeaveRequestDetailsComponent,
    ReentryVisaRequestDetailsComponent,
    ResignationRequestDetailsComponent,
    ClearanceRequestDetailsComponent,
    ClearanceRequestDetailsComponent,
    TravelRequestDetailsComponent,
    PermissionRequestDetailsComponent,
    TransferWorkerRequestsListComponent,
    TransferWorkerRequestDetailsComponent,
    ExpensesRequestsListComponent,
    ExpensesRequestDetailsComponent,
  ],
  imports: [
    CommonModule,
    HRRequestsRoutingModule,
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
    SharedModule,
    ApprovalSharedModule,
    RouterModule,
],
  providers: [DatePipe],
})
export class HRRequestsModule {}
