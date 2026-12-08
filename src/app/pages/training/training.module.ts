import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { TrainingRoutingModule } from './training-routing.module';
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
import { TrainingRequestsListComponent } from './training-requests-list/training-requests-list.component';

import { SharedModule } from '../shared/shared.module';

@NgModule({
  declarations: [
    TrainingRequestsListComponent
  ],
  imports: [
    SharedModule,
    CommonModule,
    TrainingRoutingModule,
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
  ],
  providers: [DatePipe],
})
export class TrainingModule {}
