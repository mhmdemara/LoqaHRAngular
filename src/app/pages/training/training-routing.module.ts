import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TrainingRequestsListComponent } from './training-requests-list/training-requests-list.component';

const routes: Routes = [
  {
    path: 'requests-list',
    component: TrainingRequestsListComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TrainingRoutingModule {}
