import { CommonModule, DatePipe } from '@angular/common';
import { LOCALE_ID, NgModule } from '@angular/core';
import { AttendanceRoutingModule } from './attendance-routing.module';
import { CheckInCheckOutComponent } from './check-in-check-out/check-in-check-out.component';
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
import { AttendanceListComponent } from './attendance-list/attendance-list.component';
import {
  provideNativeDateAdapter,
  MAT_DATE_LOCALE,
} from '@angular/material/core';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { SharedModule } from '../shared/shared.module';
import { AllUsersAttendanceHistoryComponent } from './all-users-attendance-history/all-users-attendance-history.component';
import { AllUsersAttendanceTrackerComponent } from './all-users-attendance-tracker/all-users-attendance-tracker.component';
import { AttendanceReportComponent } from './attendance-report/attendance-report.component';


@NgModule({
  declarations: [
    CheckInCheckOutComponent,
    AttendanceListComponent,
    AllUsersAttendanceHistoryComponent,
    AllUsersAttendanceTrackerComponent,
    AttendanceReportComponent
  ],
  imports: [
    CommonModule,
    AttendanceRoutingModule,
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
    SharedModule,
  ],
  providers: [
    {
      provide: LOCALE_ID,
      deps: [DirectionService],
      useFactory: (langService: DirectionService) => langService.lang,
    },
    DatePipe,
    provideNativeDateAdapter(), // 👈 provides native JS Date adapter
    // { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }, // optional
  ],
})
export class AttendanceModule {}
