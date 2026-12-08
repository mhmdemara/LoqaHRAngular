import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { UsersListComponent } from './users-list/users-list.component';
import { AddEditUserComponent } from './add-edit-user/add-edit-user.component';
import { UsersTimeKeeperComponent } from './users-time-keeper/users-time-keeper.component';
import { AddEditProfileComponent } from './add-edit-profile/add-edit-profile.component';

const routes: Routes = [
  {
    path: 'list',
    component: UsersListComponent,
  },
  {
    path: 'users-time-keeper-list',
    component: UsersTimeKeeperComponent,
  },
  {
    path: 'user/:id',
    component: AddEditUserComponent,
  },
  {
    path: 'update-profile',
    component: AddEditProfileComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class UserManagementRoutingModule {}
