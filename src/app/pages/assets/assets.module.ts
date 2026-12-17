import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { roleGuard } from 'src/base/guards/role.guard';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { SharedModule } from '../shared/shared.module';
import { AssetApprovalsComponent } from './asset-approvals.component';
import { AssetDetailsDialogComponent } from './asset-details-dialog.component';
import { AssetEditDialogComponent } from './asset-edit-dialog.component';
import { AssetsListComponent } from './assets-list.component';
import { ErpSyncComponent } from './erp-sync.component';

const ERP_ADMINS = [RolesEnum.Admin, RolesEnum.SuperAdmin, RolesEnum.HR, RolesEnum.ITSupport];

/**
 * Fixed assets and the D365 integration.
 *   /assets/list        assets (everyone: own assets; admin / ITSupport / HR: all, or one employee's by e-mail)
 *   /assets/approvals   assets waiting for an approver (new asset / branch change)
 *   /assets/erp-sync    the D365 outbox: approved requests and edited assets sent / waiting / failed
 */
const routes: Routes = [
  { path: 'list', component: AssetsListComponent },
  { path: 'approvals', component: AssetApprovalsComponent },
  { path: 'erp-sync', component: ErpSyncComponent, canActivate: [roleGuard], data: { roles: ERP_ADMINS } },
  { path: '', redirectTo: 'list', pathMatch: 'full' },
];

@NgModule({
  declarations: [AssetsListComponent, AssetDetailsDialogComponent, AssetEditDialogComponent, AssetApprovalsComponent, ErpSyncComponent],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule, MaterialModule, SharedModule, RouterModule.forChild(routes)],
})
export class AssetsModule {}
