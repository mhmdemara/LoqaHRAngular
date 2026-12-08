import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RequestTypeListComponent } from './request-type-list/request-type-list.component';

/** /request-types/leave | travel | training | resignation | loan | expense (see request-types.config.ts) */
const routes: Routes = [
  { path: '', redirectTo: 'leave', pathMatch: 'full' },
  { path: ':type', component: RequestTypeListComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RequestTypesRoutingModule {}
