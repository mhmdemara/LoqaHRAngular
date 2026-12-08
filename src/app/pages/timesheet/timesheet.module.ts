import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { MonthViewComponent } from './month-view/month-view.component';
import { TeamTimesheetComponent } from './team-timesheet/team-timesheet.component';

/**
 * Monthly timesheets.
 *   /timesheet/my               my month day by day (+ ask for a punch correction / overtime)
 *   /timesheet/team             my direct reports (everyone for HR): totals + approve / reject / reopen
 *   /timesheet/employee/:id     one employee's month (from the team list)
 * The API checks who can see / approve whom.
 */
const routes: Routes = [
  { path: 'my', component: MonthViewComponent },
  { path: 'team', component: TeamTimesheetComponent },
  { path: 'employee/:id', component: MonthViewComponent },
  { path: '', redirectTo: 'my', pathMatch: 'full' },
];

@NgModule({
  declarations: [MonthViewComponent, TeamTimesheetComponent],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, RouterModule.forChild(routes)],
})
export class TimesheetModule {}
