import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LeaveRequestsListComponent } from './leave-requests-list/leave-requests-list.component';

const routes: Routes = [
  {
    path: 'leave-requests',
    component: LeaveRequestsListComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class LeaveManagementRoutingModule { }
