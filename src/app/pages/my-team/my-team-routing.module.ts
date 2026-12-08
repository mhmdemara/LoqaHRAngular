
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TeamShiftsListComponent } from './team-shifts-list/team-shifts-list.component';
import { TeamAttendanceHistoryComponent } from './team-attendance-history/team-attendance-history.component';
import { TeamAttendanceReportComponent } from './team-attendance-one-day/team-attendance-report.component';
import { TeamListComponent } from './team-list/team-list.component';
import { TeamManagerShiftsComponent } from './team-manager-shifts/team-manager-shifts.component';
import { TeamLeaveRequestsListComponent } from './team-leave-requests-list/team-leave-requests-list.component';

const routes: Routes = [
  {
    path: 'team-list',
    component: TeamListComponent,
  },
 
  {
    path: 'team-attendance',
    component: TeamAttendanceHistoryComponent,
  },{
    path: 'team-attendance-report',
    component: TeamAttendanceReportComponent,
  }, 
  {
    path: 'team-shifts',
    component: TeamShiftsListComponent,
  }, {
    path: 'team-manager-shifts',
    component: TeamManagerShiftsComponent,
  },{
    path: 'team-leave-request',
    component: TeamLeaveRequestsListComponent,
  },

  
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MyTeamRoutingModule {}
