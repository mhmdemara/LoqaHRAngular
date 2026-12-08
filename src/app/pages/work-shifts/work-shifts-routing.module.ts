import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { WorkShiftsListComponent } from './work-shifts-list/work-shifts-list.component';
import { AddEditWorkShiftComponent } from './add-edit-work-shift/add-edit-work-shift.component';

const routes: Routes = [
  {
    path: 'work-shifts-list',
    component: WorkShiftsListComponent,
  },
  {
    path: ':id',
    component: AddEditWorkShiftComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class WorkShiftsRoutingModule {}
