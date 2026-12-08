import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LeaveBalanceAllComponent } from './leave-balance-list/leave-balance-all.component';
const routes: Routes = [
  {
    path: 'leave-balance',
    component: LeaveBalanceAllComponent,
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportsRoutingModule {}
