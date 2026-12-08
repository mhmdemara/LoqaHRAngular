import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { PermissionsRoutingModule } from './permissions-routing.module';
import { MyPermissionRequestsListComponent } from './my-permission-requests-list/my-permission-requests-list.component';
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
import { PermissionTypeListComponent } from './permission-type-list/permission-type-list.component';
import { AddEditPermissionTypeComponent } from './permission-type-list/add-edit-permission-type/add-edit-permission-type.component';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  declarations: [
    MyPermissionRequestsListComponent,
    PermissionTypeListComponent,
    AddEditPermissionTypeComponent
  ],
  imports: [
    CommonModule,
    PermissionsRoutingModule,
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
    SharedModule
  ],
  providers: [DatePipe],
})
export class PermissionsModule {}
