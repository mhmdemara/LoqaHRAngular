import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BasicSettingsComponent } from './basic-settings/basic-settings.component';
import { DashboardSettingsComponent } from './dashboard-settings/dashboard-settings.component';
import { SmsSettingsComponent } from './sms-settings/sms-settings.component';
import { MobileAppSettingsComponent } from './mobile-app-settings/mobile-app-settings.component';
import { PaypalSettingsComponent } from './paypal-settings/paypal-settings.component';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';

const routes: Routes = [
  {
    // per-company settings: attendance, approvals, records, recruitment, ERP connections
    path: 'company',
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.Admin, RolesEnum.SuperAdmin] },
    loadComponent: () =>
      import('./company-settings/company-settings.component').then((m) => m.CompanySettingsComponent),
  },
  {
    // what the company still has to configure
    path: 'setup',
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.Admin, RolesEnum.SuperAdmin] },
    loadComponent: () =>
      import('./company-setup/company-setup.component').then((m) => m.CompanySetupComponent),
  },
  {
    // the company's e-mail server (SMTP)
    path: 'email',
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.Admin, RolesEnum.SuperAdmin] },
    loadComponent: () =>
      import('./email-server/email-server.component').then((m) => m.EmailServerComponent),
  },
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
