import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { ClearanceManagementRoutingModule } from './clearance-management-routing.module';
import { ClearanceRequestsListComponent } from './clearance-requests-list/clearance-requests-list.component';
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
import { ClearanceItemsListComponent } from './clearance-requests-list/clearance-items-list/clearance-items-list.component';
import { MatTabsModule } from '@angular/material/tabs';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  declarations: [
    ClearanceRequestsListComponent, 
    ClearanceItemsListComponent
  ],
  imports: [
    CommonModule,
    ClearanceManagementRoutingModule,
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
export class ClearanceManagementModule {}
