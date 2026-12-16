import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { SharedModule } from '../shared/shared.module';
import { AssignmentDialogComponent } from './assignment-dialog.component';
import { PayCodeDialogComponent } from './pay-code-dialog.component';
import { PayRuleDialogComponent } from './pay-rule-dialog.component';
import { PaySetupComponent } from './pay-setup.component';
import { PayrollLineDialogComponent } from './payroll-line-dialog.component';
import { PayrollRunsComponent } from './payroll-runs.component';
import { ShiftAssignmentsComponent } from './assignments.component';
import { RosterComponent } from './roster.component';
import { RotationDialogComponent } from './rotation-dialog.component';
import { ShiftSetupComponent } from './shift-setup.component';
import { ShiftTemplateDialogComponent } from './shift-template-dialog.component';

const HR = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/**
 * Shift rotations.
 *   /shifts/setup         shifts (start / end, grace, flexible start, colour) and rotations (HR)
 *   /shifts/assignments   employees on rotations (HR)
 *   /shifts/roster        who works which shift each day (HR: everyone, manager: team)
 *   /shifts/pay-setup     attendance deductions / additions: pay codes (D365 transaction types) and rules (HR)
 *   /shifts/attendance-payroll   the monthly deductions / additions from approved timesheets, sent to D365 (HR)
 */
const routes: Routes = [
  { path: 'setup', component: ShiftSetupComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'assignments', component: ShiftAssignmentsComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'roster', component: RosterComponent },
  { path: 'pay-setup', component: PaySetupComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'attendance-payroll', component: PayrollRunsComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: '', redirectTo: 'roster', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    ShiftSetupComponent,
    ShiftTemplateDialogComponent,
    RotationDialogComponent,
    ShiftAssignmentsComponent,
    AssignmentDialogComponent,
    RosterComponent,
    PaySetupComponent,
    PayCodeDialogComponent,
    PayRuleDialogComponent,
    PayrollRunsComponent,
    PayrollLineDialogComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule, MaterialModule, SharedModule, RouterModule.forChild(routes)],
})
export class ShiftsModule {}
