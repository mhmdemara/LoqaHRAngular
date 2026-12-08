import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ClearanceRequestsListComponent } from './clearance-requests-list/clearance-requests-list.component';

const routes: Routes = [
  {
    path: 'clearance-requests',
    component: ClearanceRequestsListComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ClearanceManagementRoutingModule {}
