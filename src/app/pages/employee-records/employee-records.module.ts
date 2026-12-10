import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { SharedModule } from '../shared/shared.module';
import { ContractDialogComponent } from './contract-dialog.component';
import { ContractImportDialogComponent } from './contract-import-dialog.component';
import { ContractsComponent } from './contracts.component';
import { DocumentDialogComponent } from './document-dialog.component';
import { DocumentsComponent } from './documents.component';
import { MyRecordsComponent } from './my-records.component';
import { ProbationComponent } from './probation.component';
import { ProbationDetailsDialogComponent, ProbationEvaluateDialogComponent, ProbationStartDialogComponent } from './probation-dialogs.component';
import { EmployeePickerComponent } from './records.utils';
import { ActionDialogComponent, ActionsComponent } from './actions.component';
import { ExitInterviewViewComponent, HandoverDialogComponent, HandoverListComponent, LeaversComponent, MyExitComponent } from './exit.component';
import { ProvisioningComponent, ProvisioningDialogComponent, ProvisioningItemDialogComponent } from './provisioning.component';

const HR = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/**
 * Employee records.
 *   /employee-records/documents   documents with expiry, missing mandatory ones (HR)
 *   /employee-records/contracts   contracts, renewals, endings (HR)
 *   /employee-records/probation   probation periods and evaluations (manager: team, HR: everyone)
 *   /employee-records/mine        my documents, contracts and probation
 *   /employee-records/actions     promotions, terminations, rehires (HR; manager: promotions of his team)
 *   /employee-records/leavers     leaving employees: handover, exit interview, clearance (manager: team, HR: everyone)
 *   /employee-records/exit        my exit interview and handover tasks
 *   /employee-records/provisioning devices / accounts / access requests and the items my team handles
 */
const routes: Routes = [
  { path: 'documents', component: DocumentsComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'contracts', component: ContractsComponent, canActivate: [roleGuard], data: { roles: HR } },
  { path: 'probation', component: ProbationComponent },
  { path: 'mine', component: MyRecordsComponent },
  { path: 'actions', component: ActionsComponent },
  { path: 'leavers', component: LeaversComponent },
  { path: 'exit', component: MyExitComponent },
  { path: 'provisioning', component: ProvisioningComponent },
  { path: '', redirectTo: 'mine', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    EmployeePickerComponent,
    DocumentsComponent,
    DocumentDialogComponent,
    ContractsComponent,
    ContractDialogComponent,
    ContractImportDialogComponent,
    ProbationComponent,
    ProbationEvaluateDialogComponent,
    ProbationDetailsDialogComponent,
    ProbationStartDialogComponent,
    MyRecordsComponent,
    ActionsComponent,
    ActionDialogComponent,
    LeaversComponent,
    HandoverDialogComponent,
    HandoverListComponent,
    ExitInterviewViewComponent,
    MyExitComponent,
    ProvisioningComponent,
    ProvisioningDialogComponent,
    ProvisioningItemDialogComponent,
  ],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule, RouterModule.forChild(routes)],
})
export class EmployeeRecordsModule {}
