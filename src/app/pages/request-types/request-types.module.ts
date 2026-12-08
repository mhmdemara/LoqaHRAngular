import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { RequestTypesRoutingModule } from './request-types-routing.module';
import { RequestTypeListComponent } from './request-type-list/request-type-list.component';
import { AddEditRequestTypeComponent } from './request-type-list/add-edit-request-type/add-edit-request-type.component';
import { OrgChartComponent } from './org-chart/org-chart.component';

@NgModule({
  declarations: [RequestTypeListComponent, AddEditRequestTypeComponent, OrgChartComponent],
  imports: [
    CommonModule,
    RequestTypesRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    MaterialModule,
    SharedModule,
  ],
})
export class RequestTypesModule {}
