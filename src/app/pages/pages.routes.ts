import { Routes } from '@angular/router';
import { StarterComponent } from './starter/starter.component';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';

export const PagesRoutes: Routes = [
  {
    path: '',
    component: StarterComponent,
    data: {
      title: 'Starter',
      urls: [
        { title: 'Dashboard', url: '/dashboard' },
        { title: 'Starter' },
      ],
    },
  },
  {
    // company dashboard (HR / admin): GET api/v1/dashboard/company
    path: 'company',
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.Admin, RolesEnum.HR] },
    loadComponent: () =>
      import('./dashboards/company/company-dashboard.component').then((m) => m.CompanyDashboardComponent),
  },
  {
    // platform dashboard (LoqaHR owner): GET api/v1/dashboard/platform
    path: 'platform',
    canActivate: [roleGuard],
    data: { roles: [RolesEnum.SuperAdmin] },
    loadComponent: () =>
      import('./dashboards/platform/platform-dashboard.component').then((m) => m.PlatformDashboardComponent),
  },
];
