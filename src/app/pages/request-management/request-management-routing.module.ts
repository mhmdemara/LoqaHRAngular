import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PendingRequestsForActionComponent } from './pending-requests-for-action/pending-requests-for-action.component';
import { RequestDetailsComponent } from './request-details/request-details.component';
import { AllPendingRequestsComponent } from './all-pending-requests/all-pending-requests.component';
import { ApprovedRequestsComponent } from './approved-requests/approved-requests.component';
import { InactiveRequestsComponent } from './inactive-pending-requests/inactive-requests.component';

const routes: Routes = [
  {
    path: 'pending-requests-list',
    component: PendingRequestsForActionComponent,
  },
  {
    path: 'all-pending-requests',
    component: AllPendingRequestsComponent,
  },
  {
    path: 'approval-history',
    component: ApprovedRequestsComponent,
  },
  {
    path: 'inactive-approval',
    component: InactiveRequestsComponent,
  },
  {
    path: 'request-details/:type/:id',
    component: RequestDetailsComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RequestManagementRoutingModule {}
