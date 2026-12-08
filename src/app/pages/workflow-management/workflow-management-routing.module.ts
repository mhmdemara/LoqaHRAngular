import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { WorkflowListComponent } from './workflow-list/workflow-list.component';
import { AddEditWorkflowComponent } from './add-edit-workflow/add-edit-workflow.component';

const routes: Routes = [
  {
    path: 'list',
    component: WorkflowListComponent,
  },
  {
    path: 'workflow/:id',
    component: AddEditWorkflowComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class WorkflowManagementRoutingModule {}
