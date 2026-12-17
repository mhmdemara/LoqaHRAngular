import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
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
import { SharedModule } from "../shared/shared.module";
import { LeaveBalanceAllComponent } from './leave-balance-list/leave-balance-all.component';
import { ReportsRoutingModule } from './reports-routing.module';
import { NgApexchartsModule } from 'ng-apexcharts';
import { RouterModule } from '@angular/router';
import { RepChartComponent } from './analytics/rep-chart.component';
import { BiKeyDialogComponent, BiSecretDialogComponent, RepBiKeysComponent } from './analytics/bi-keys.component';
import { RepBuilderComponent, RepSavedComponent, SaveReportDialogComponent } from './analytics/builder.component';
import {
  RepHubComponent, RepLearningTalentComponent, RepNitaqatComponent, RepOverviewComponent, RepPayrollComponent, RepTurnoverComponent,
} from './analytics/standard-reports.component';
import { RepWorkforceComponent } from './analytics/workforce.component';
import { DashSourceComponent } from '../dashboards/drill';

@NgModule({
  declarations: [
    LeaveBalanceAllComponent,
    RepChartComponent,
    RepHubComponent,
    RepOverviewComponent,
    RepTurnoverComponent,
    RepNitaqatComponent,
    RepPayrollComponent,
    RepLearningTalentComponent,
    RepWorkforceComponent,
    RepBuilderComponent,
    SaveReportDialogComponent,
    RepSavedComponent,
    RepBiKeysComponent,
    BiKeyDialogComponent,
    BiSecretDialogComponent,
  ],
  imports: [
    CommonModule,
    ReportsRoutingModule,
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
    NgApexchartsModule,
    RouterModule,
    DashSourceComponent,
  ],
  providers: [DatePipe],
})
export class ReportsModule {}
