import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { SettingsRoutingModule } from './settings-routing.module';
import { BasicSettingsComponent } from './basic-settings/basic-settings.component';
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
import { DashboardSettingsComponent } from './dashboard-settings/dashboard-settings.component';
import { SmsSettingsComponent } from './sms-settings/sms-settings.component';
import { MobileAppSettingsComponent } from './mobile-app-settings/mobile-app-settings.component';
import { PaypalSettingsComponent } from './paypal-settings/paypal-settings.component';

@NgModule({
  declarations: [
    BasicSettingsComponent,
    DashboardSettingsComponent,
    SmsSettingsComponent,
    MobileAppSettingsComponent,
    PaypalSettingsComponent,
  ],
  imports: [
    CommonModule,
    SettingsRoutingModule,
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
export class SettingsModule {}
