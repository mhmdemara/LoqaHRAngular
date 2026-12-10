import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';

import { SharedRoutingModule } from './shared-routing.module';
import { LocalizedDatePipe } from 'src/base/pipes/localizedDate.pipe';
import { NgxMaskDirective, NgxMaskPipe, provideNgxMask } from 'ngx-mask';
import { MAT_SELECTSEARCH_DEFAULT_OPTIONS, MatSelectSearchOptions, NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { MaterialModule } from 'src/app/material.module';
import { StatusBadgeComponent } from './components/status-badge/status-badge.component';
import { ConditionBuilderComponent } from './components/condition-builder/condition-builder.component';
import { TableToolsComponent } from './components/table-tools/table-tools.component';
import { PageHeaderComponent } from './components/page-header/page-header.component';
import { ResponsiveTableDirective } from './directives/responsive-table.directive';
import { SalaryLinesComponent } from './components/salary-lines/salary-lines.component';

@NgModule({
  declarations: [LocalizedDatePipe, StatusBadgeComponent, ConditionBuilderComponent, TableToolsComponent, PageHeaderComponent, ResponsiveTableDirective, SalaryLinesComponent],
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    MaterialModule,
    SharedRoutingModule,
    NgxMaskDirective,
    NgxMaskPipe,
    NgxMatSelectSearchModule,
  ],
  providers: [
    provideNgxMask(),
    {
      provide: MAT_SELECTSEARCH_DEFAULT_OPTIONS,
      useValue: <MatSelectSearchOptions>{
        closeIcon: 'delete',
        noEntriesFoundLabel: 'No options found',
      },
    },
  ],
  exports: [
    LocalizedDatePipe,
    NgxMaskDirective,
    NgxMaskPipe,
    NgxMatSelectSearchModule,
    StatusBadgeComponent,
    ConditionBuilderComponent,
    TableToolsComponent,
    PageHeaderComponent,
    ResponsiveTableDirective,
    SalaryLinesComponent,
  ],
})
export class SharedModule {}
