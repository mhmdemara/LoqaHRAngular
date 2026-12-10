import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { PerfMeterComponent, PerfNoteDialogComponent, PerfPersonPickerComponent, PerfStatusComponent } from './perf-shared.component';

/** Small widgets shared by the performance and learning pages (status chip, meter, people picker, note dialog). */
@NgModule({
  declarations: [PerfStatusComponent, PerfMeterComponent, PerfPersonPickerComponent, PerfNoteDialogComponent],
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule],
  exports: [PerfStatusComponent, PerfMeterComponent, PerfPersonPickerComponent, PerfNoteDialogComponent],
})
export class PerfSharedModule {}
