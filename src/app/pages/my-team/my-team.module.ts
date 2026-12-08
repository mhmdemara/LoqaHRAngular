import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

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
import { SharedModule } from "../shared/shared.module";
import {  MyTeamRoutingModule } from './my-team-routing.module';
import { TeamShiftsListComponent } from './team-shifts-list/team-shifts-list.component';
import { TeamAttendanceHistoryComponent } from './team-attendance-history/team-attendance-history.component';
import { TeamAttendanceReportComponent } from './team-attendance-one-day/team-attendance-report.component';
import { TeamListComponent } from './team-list/team-list.component';
import { TeamManagerShiftsComponent } from './team-manager-shifts/team-manager-shifts.component';
import { TeamLeaveRequestsListComponent } from './team-leave-requests-list/team-leave-requests-list.component';

@NgModule({
  declarations: [
    TeamShiftsListComponent,
    TeamAttendanceHistoryComponent,
    TeamAttendanceReportComponent,
    TeamListComponent,
    TeamManagerShiftsComponent,
    TeamLeaveRequestsListComponent
  ],
  imports: [
    CommonModule,
    MyTeamRoutingModule,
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
    SharedModule
],
  providers: [DatePipe],
})
export class MyTeamModule {}
