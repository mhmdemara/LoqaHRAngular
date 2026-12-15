import { ClearanceRequestDetailsComponent } from './clearance-requests-list/clearance-request-details/clearance-request-details.component';
import { ResignationRequestDetailsComponent } from './resignation-requests-list/resignation-request-details/resignation-request-details.component';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResignationRequestsAllComponent } from './resignation-requests-list/resignation-requests-all.component';
import { PermissionRequestsAllComponent } from './permission-requests-list/permission-requests-all.component';
import { TrainingRequestsAllComponent } from './training-requests-list/training-requests-all.component';
import { TravelRequestsAllComponent } from './travel-requests-list/travel-requests-all.component';
import { LeaveRequestsAllComponent } from './leave-requests-list/leave-requests-all.component';
import { ReentryVisaAllComponent } from './reentry-visa-list/reentry-visa-all.component';
import { ClearanceRequestsAllComponent } from './clearance-requests-list/clearance-requests-all.component';
import { BankInstallationAllComponent } from './bank-installation-list/bank-installation-all.component';
import { LetterRequestsAllComponent } from './letter-requests-list/letter-requests-all.component';
import { LeaveRequestDetailsComponent } from './leave-requests-list/leave-request-details/leave-request-details.component';
import { ReentryVisaRequestDetailsComponent } from './reentry-visa-list/reentry-visa-request-details/reentry-visa-request-details.component';
import { TravelRequestDetailsComponent } from './travel-requests-list/travel-request-details/travel-request-details.component';
import { PermissionRequestDetailsComponent } from './permission-requests-list/permission-request-details/permission-request-details.component';
import { TransferWorkerRequestsListComponent } from './transfer-worker-requests-list/transfer-worker-requests-list.component';
import { TransferWorkerRequestDetailsComponent } from './transfer-worker-requests-list/transfer-worker-request-details/transfer-worker-request-details.component';
import { ExpensesRequestDetailsComponent } from './expenses-requests-list/expenses-request-details/expenses-request-details.component';
import { ExpensesRequestsListComponent } from './expenses-requests-list/expenses-requests-list.component';

const routes: Routes = [
  {
    path: 'all-resignation',
    component: ResignationRequestsAllComponent,
  },
  {
    path: 'all-leaves',
    component: LeaveRequestsAllComponent,
  },
  {
    path: 'all-reentry-visa',
    component: ReentryVisaAllComponent,
  },
  {
    path: 'all-clearance',
    component: ClearanceRequestsAllComponent,
  },
  {
    path: 'all-business-trip',
    component: TravelRequestsAllComponent,
  },
  {
    path: 'all-training',
    component: TrainingRequestsAllComponent,
  },
  {
    path: 'all-bank-installation',
    component: BankInstallationAllComponent,
  },
  {
    path: 'all-excuse',
    component: PermissionRequestsAllComponent,
  },
  {
    path: 'all-letters',
    component: LetterRequestsAllComponent,
  },
  {
    path: 'all-transfer-workers',
    component: TransferWorkerRequestsListComponent,
  },
  {
    path: 'all-expenses',
    component: ExpensesRequestsListComponent,
  },
  {
    path: 'leave-request-details/:id',
    component: LeaveRequestDetailsComponent,
  },
  {
    path: 'reentry-visa-request-details/:id',
    component: ReentryVisaRequestDetailsComponent,
  },
  {
    path: 'clearance-request-details/:id',
    component: ClearanceRequestDetailsComponent,
  },
  {
    path: 'resignation-request-details/:id',
    component: ResignationRequestDetailsComponent,
  },
  {
    path: 'travel-request-details/:id',
    component: TravelRequestDetailsComponent,
  },
  {
    path: 'permission-request-details/:id',
    component: PermissionRequestDetailsComponent,
  },
  {
    path: 'transfer-worker-request-details/:id',
    component: TransferWorkerRequestDetailsComponent,
  },
  {
    path: 'expenses-request-details/:id',
    component: ExpensesRequestDetailsComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class HRRequestsRoutingModule {}
