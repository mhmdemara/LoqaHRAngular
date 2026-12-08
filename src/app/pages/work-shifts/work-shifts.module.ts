import { LOCALE_ID, NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { WorkShiftsRoutingModule } from './work-shifts-routing.module';
import { WorkShiftsListComponent } from './work-shifts-list/work-shifts-list.component';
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
import { DirectionService } from 'src/app/services/layout/direction.service';
import { AddEditWorkShiftComponent } from './add-edit-work-shift/add-edit-work-shift.component';
import { AddShiftLineComponent } from './add-shift-line/add-shift-line.component';
import { MatNativeDateModule } from '@angular/material/core';
import { SharedModule } from '../shared/shared.module';


@NgModule({
  declarations: [
    WorkShiftsListComponent,
    AddEditWorkShiftComponent,
    AddShiftLineComponent,
  ],
  imports: [
    CommonModule,
    WorkShiftsRoutingModule,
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
    MatNativeDateModule,
    SharedModule,
  ],
  providers: [
    {
      provide: LOCALE_ID,
      deps: [DirectionService],
      useFactory: (langService: DirectionService) => langService.lang,
    },
    DatePipe,
  ],
})
export class WorkShiftsModule {}
