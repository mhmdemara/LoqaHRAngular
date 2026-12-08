import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MyPermissionRequestsListComponent } from './my-permission-requests-list/my-permission-requests-list.component';
import { PermissionTypeListComponent } from './permission-type-list/permission-type-list.component';

const routes: Routes = [
  {
    path: 'my-permission-requests',
    component: MyPermissionRequestsListComponent,
  },
  {
    path: 'permission-type-list',
    component: PermissionTypeListComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PermissionsRoutingModule {}
