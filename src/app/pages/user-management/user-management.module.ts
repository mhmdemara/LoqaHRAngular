import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { UserManagementRoutingModule } from './user-management-routing.module';
import { UsersListComponent } from './users-list/users-list.component';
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
import { AddEditUserComponent } from './add-edit-user/add-edit-user.component';
import { UsersTimeKeeperComponent } from './users-time-keeper/users-time-keeper.component';
import { AddEditUserShiftComponent } from './users-time-keeper/add-edit-user-shift/add-edit-user-shift.component';
import { SharedModule } from '../shared/shared.module';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { AssignBranchesToUserComponent } from './assign-branches-to-user/assign-branches-to-user.component';
import { AssignRolesToUserComponent } from './assign-roles-to-user/assign-roles-to-user.component';
import { AddEditProfileComponent } from './add-edit-profile/add-edit-profile.component';

@NgModule({
  declarations: [
    UsersListComponent,
    AddEditUserComponent,
    UsersTimeKeeperComponent,
    AddEditUserShiftComponent,
    AssignBranchesToUserComponent,
    AssignRolesToUserComponent,
    AddEditProfileComponent,
  ],
  imports: [
    CommonModule,
    UserManagementRoutingModule,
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
    MatAutocompleteModule
  ],
  providers: [DatePipe],
})
export class UserManagementModule {}
