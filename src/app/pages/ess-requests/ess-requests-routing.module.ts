import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RequestsPageComponent } from './requests-page.component';

const routes: Routes = [
  { path: 'hr', redirectTo: 'hr/leave', pathMatch: 'full' },
  { path: 'hr/:type', component: RequestsPageComponent, data: { mode: 'hr' } },
  { path: ':type', component: RequestsPageComponent, data: { mode: 'self' } },
  { path: '', redirectTo: 'leave', pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class EssRequestsRoutingModule {}
