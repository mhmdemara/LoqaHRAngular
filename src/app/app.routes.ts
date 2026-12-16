import { Routes } from '@angular/router';
import { BlankComponent } from './layouts/blank/blank.component';
import { FullComponent } from './layouts/full/full.component';

export const routes: Routes = [
  {
    // public blog: list + post (api/Blogs/Active, api/Blogs/{slug})
    path: 'page',
    loadComponent: () =>
      import('./pages/blog/blog-list.component').then((m) => m.BlogListComponent),
  },
  {
    path: 'page/:slug',
    loadComponent: () =>
      import('./pages/blog/blog-post.component').then((m) => m.BlogPostComponent),
  },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: '',
    component: FullComponent,
    children: [
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./pages/pages.routes').then((m) => m.PagesRoutes),
      },
      {
        path: 'users',
        loadChildren: () =>
          import('./pages/user-management/user-management.module').then(
            (m) => m.UserManagementModule
          ),
      },
      {
        path: 'leave-management',
        loadChildren: () =>
          import('./pages/leave-management/leave-management.module').then(
            (m) => m.LeaveManagementModule
          ),
      },
      {
        path: 'clearance',
        loadChildren: () =>
          import(
            './pages/clearance-management/clearance-management.module'
          ).then((m) => m.ClearanceManagementModule),
      },
      {
        path: 'attendance',
        loadChildren: () =>
          import('./pages/attendance/attendance.module').then(
            (m) => m.AttendanceModule
          ),
      },
      {
        path: 'organization',
        loadChildren: () =>
          import('./pages/request-types/request-types.module').then(
            (m) => m.RequestTypesModule
          ),
      },
      {
        path: 'learning',
        loadChildren: () => import('./pages/learning/learning.module').then((m) => m.LearningModule),
      },
      {
        path: 'talent',
        loadChildren: () => import('./pages/talent/talent.module').then((m) => m.TalentModule),
      },
      {
        path: 'relations',
        loadChildren: () => import('./pages/relations/relations.module').then((m) => m.RelationsModule),
      },
      {
        path: 'performance',
        loadChildren: () => import('./pages/performance/performance.module').then((m) => m.PerformanceModule),
      },
      {
        path: 'employee-records',
        loadChildren: () => import('./pages/employee-records/employee-records.module').then((m) => m.EmployeeRecordsModule),
      },
      {
        path: 'shifts',
        loadChildren: () => import('./pages/shifts/shifts.module').then((m) => m.ShiftsModule),
      },
      {
        path: 'assets',
        loadChildren: () => import('./pages/assets/assets.module').then((m) => m.AssetsModule),
      },
      {
        path: 'timesheet',
        loadChildren: () =>
          import('./pages/timesheet/timesheet.module').then((m) => m.TimesheetModule),
      },
      {
        path: 'system',
        loadChildren: () =>
          import('./pages/system/system.module').then((m) => m.SystemModule),
      },
      {
        path: 'request-types',
        loadChildren: () =>
          import('./pages/request-types/request-types.module').then(
            (m) => m.RequestTypesModule
          ),
      },
      {
        path: 'permissions',
        loadChildren: () =>
          import('./pages/permissions/permissions.module').then(
            (m) => m.PermissionsModule
          ),
      },
      {
        path: 'resignation',
        loadChildren: () =>
          import('./pages/resignation/resignation.module').then(
            (m) => m.ResignationModule
          ),
      },
      {
        path: 'training',
        loadChildren: () =>
          import('./pages/training/training.module').then(
            (m) => m.TrainingModule
          ),
      },
      {
        path: 'travel',
        loadChildren: () =>
          import('./pages/travel/travel.module').then((m) => m.TravelModule),
      },
      {
        // hub pages: many setup / list pages as cards (sidebar-data.ts items with "hub")
        path: 'hub/:id',
        loadComponent: () => import('./pages/hub/hub-page.component').then((m) => m.HubPageComponent),
      },
      {
        path: 'settings',
        loadChildren: () =>
          import('./pages/settings/settings.module').then(
            (m) => m.SettingsModule
          ),
      },
      {
        path: 'workflow-management',
        loadChildren: () =>
          import('./pages/workflow-management/workflow-management.module').then(
            (m) => m.WorkflowManagementModule
          ),
      },
      {
        path: 'request-management',
        loadChildren: () =>
          import('./pages/request-management/request-management.module').then(
            (m) => m.RequestManagementModule
          ),
      },
      {
        path: 'work-shifts',
        loadChildren: () =>
          import('./pages/work-shifts/work-shifts.module').then(
            (m) => m.WorkShiftsModule
          ),
      },
      {
        path: 'branches',
        loadChildren: () =>
          import('./pages/branches/branches.module').then(
            (m) => m.BranchesModule
          ),
      },
      {
        path: 'requests',
        loadChildren: () =>
          import('./pages/ess-requests/ess-requests.module').then((m) => m.EssRequestsModule),
      },
      {
        path: 'hr',
        loadChildren: () =>
          import('./pages/hr-all-requests/hr-requests.module').then(
            (m) => m.HRRequestsModule
          ),
      }, 
      {
        path: 'evaluation',
        loadChildren: () =>
          import('./pages/evaluation360/evaluation.module').then(
            (m) => m.EvaluationModule
          ),
      }, 
      {
        path: 'workflow',
        loadChildren: () =>
          import('./pages/workflow-ext/workflow.module').then(
            (m) => m.WorkflowModule
          ),
      }, 
      {
        path: 'recruitment',
        loadChildren: () =>
          import('./pages/recruitment/recruitment.module').then(
            (m) => m.RecruitmentModule
          ),
      },
      {
        path: 'reports',
        loadChildren: () =>
          import('./pages/report/reports.module').then(
            (m) => m.ReportsModule
          ),
      },
      {
        path: 'team',
        loadChildren: () =>
          import('./pages/my-team/my-team.module').then(
            (m) => m.MyTeamModule
          ),
      },
      // {
      //   path: 'ui-components',
      //   loadChildren: () =>
      //     import('./pages/ui-components/ui-components.routes').then(
      //       (m) => m.UiComponentsRoutes
      //     ),
      // },
      // {
      //   path: 'extra',
      //   loadChildren: () =>
      //     import('./pages/extra/extra.routes').then((m) => m.ExtraRoutes),
      // },
    ],
  },
  {
    // public careers portal (own layout, candidate login, no employee session)
    path: 'careers',
    loadChildren: () =>
      import('./pages/careers/careers.module').then((m) => m.CareersModule),
  },
  {
    path: 'authentication',
    loadChildren: () =>
      import('./pages/authentication/authentication.module').then(
        (m) => m.AuthenticationModule
      ),
  },
  {
    // there is no 'authentication/error' page: unknown urls go back to the dashboard
    path: '**',
    redirectTo: 'dashboard',
  },
];
