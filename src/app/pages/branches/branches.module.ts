import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { BranchesRoutingModule } from './branches-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { BranchesListComponent } from './branches-list/branches-list.component';
import { AddEditBranchComponent } from './add-edit-branch/add-edit-branch.component';
import { AssignUsersToBranchComponent } from './assign-users-to-branch/assign-users-to-branch.component';

@NgModule({
  declarations: [BranchesListComponent, AddEditBranchComponent,AssignUsersToBranchComponent],
  imports: [
    CommonModule,
    BranchesRoutingModule,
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
  ],
  providers: [DatePipe],
})
export class BranchesModule {}
