import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TravelRequestsListComponent } from './travel-requests-list/travel-requests-list.component';

const routes: Routes = [
  {
    path: 'requests-list',
    component: TravelRequestsListComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TravelRoutingModule {}
