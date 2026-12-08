import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResignationRequestsListComponent } from './resignation-requests-list/resignation-requests-list.component';

const routes: Routes = [
  {
    path: 'requests-list',
    component: ResignationRequestsListComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ResignationRoutingModule {}
