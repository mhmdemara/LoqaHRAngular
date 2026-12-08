import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { roleGuard } from 'src/base/guards/role.guard';
import { DelegationsComponent } from './delegation/delegations.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'delegations' },
  { path: 'delegations', component: DelegationsComponent, data: { admin: false } },
  {
    path: 'admin/delegations',
    component: DelegationsComponent,
    canActivate: [roleGuard],
    data: { admin: true, roles: [RolesEnum.Admin, RolesEnum.HR] },
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class WorkflowRoutingModule {}
