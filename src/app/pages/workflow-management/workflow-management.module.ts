import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { WorkflowManagementRoutingModule } from './workflow-management-routing.module';
import { WorkflowListComponent } from './workflow-list/workflow-list.component';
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
import { AddEditWorkflowComponent } from './add-edit-workflow/add-edit-workflow.component';
import { CdkDropList, CdkDrag } from '@angular/cdk/drag-drop';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { SharedModule } from '../shared/shared.module';


@NgModule({
  declarations: [WorkflowListComponent, AddEditWorkflowComponent],
  imports: [
    CommonModule,
    WorkflowManagementRoutingModule,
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
    CdkDropList,
    CdkDrag,
    MatAutocompleteModule,
    SharedModule,
  ],
  providers: [DatePipe],
})
export class WorkflowManagementModule {}
