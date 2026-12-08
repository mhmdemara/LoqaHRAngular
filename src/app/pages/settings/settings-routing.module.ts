import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BasicSettingsComponent } from './basic-settings/basic-settings.component';
import { DashboardSettingsComponent } from './dashboard-settings/dashboard-settings.component';
import { SmsSettingsComponent } from './sms-settings/sms-settings.component';
import { MobileAppSettingsComponent } from './mobile-app-settings/mobile-app-settings.component';
import { PaypalSettingsComponent } from './paypal-settings/paypal-settings.component';

const routes: Routes = [
  {
    path: 'basic-settings',
    component: BasicSettingsComponent,
  },
  {
    path: 'sms-settings',
    component: SmsSettingsComponent,
  },
  {
    path: 'dashboard-settings',
    component: DashboardSettingsComponent,
  },
  {
    path: 'mobile-app-settings',
    component: MobileAppSettingsComponent,
  },
  {
    path: 'paypal-settings',
    component: PaypalSettingsComponent,
  },
  {
    // LoqaHR blog management (api/Blogs)
    path: 'blog',
    loadComponent: () =>
      import('../blog/blog-admin.component').then((m) => m.BlogAdminComponent),
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SettingsRoutingModule {}
