import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { WorkflowRoutingModule } from './workflow-routing.module';
import { DelegationsComponent } from './delegation/delegations.component';
import { DelegationDialogComponent } from './delegation/delegation-dialog.component';

/** Approval delegation (my delegations + HR administration). */
@NgModule({
  declarations: [DelegationsComponent, DelegationDialogComponent],
  imports: [CommonModule, WorkflowRoutingModule, FormsModule, ReactiveFormsModule, TranslateModule, MaterialModule, SharedModule],
  providers: [DatePipe, provideNativeDateAdapter()],
})
export class WorkflowModule {}
