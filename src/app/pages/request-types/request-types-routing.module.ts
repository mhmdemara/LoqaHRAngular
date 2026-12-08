import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RequestTypeListComponent } from './request-type-list/request-type-list.component';
import { OrgChartComponent } from './org-chart/org-chart.component';

/**
 * /request-types/leave | travel | training | resignation | loan | expense
 * /organization/department | businessUnit | position | holiday, /organization/chart
 * (the same module is mounted on both paths; see request-types.config.ts)
 */
const routes: Routes = [
  { path: '', redirectTo: 'leave', pathMatch: 'full' },
  { path: 'chart', component: OrgChartComponent },
  { path: ':type', component: RequestTypeListComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RequestTypesRoutingModule {}
