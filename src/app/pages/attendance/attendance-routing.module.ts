import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CheckInCheckOutComponent } from './check-in-check-out/check-in-check-out.component';
import { AttendanceListComponent } from './attendance-list/attendance-list.component';
import { AllUsersAttendanceHistoryComponent } from './all-users-attendance-history/all-users-attendance-history.component';
import { AllUsersAttendanceTrackerComponent } from './all-users-attendance-tracker/all-users-attendance-tracker.component';
import { AttendanceReportComponent } from './attendance-report/attendance-report.component';

const routes: Routes = [
  {
    path: 'attendance-list',
    component: AttendanceListComponent,
  },
  {
    path: 'all-users-attendance-list',
    component: AllUsersAttendanceHistoryComponent,
  },
   {
    path: 'all-users-attendance-tracker',
    component: AllUsersAttendanceTrackerComponent,
  },
  {
    path: 'attendance-report',
    component: AttendanceReportComponent,
  },
  
  // {
  //   path: 'check-in-check-out',
  //   component: CheckInCheckOutComponent,
  // },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AttendanceRoutingModule {}
