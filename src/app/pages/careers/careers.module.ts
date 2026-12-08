import { NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from '../shared/shared.module';
import { RecruitmentCommonModule } from '../recruitment/common/recruitment-common';
import { CareersLayoutComponent } from './careers-layout.component';
import {
  CareersApplicationsComponent, CareersJobComponent, CareersJobsComponent, CareersLoginComponent, CareersPrivacyComponent, CareersProfileComponent,
} from './careers-pages.component';
import { CareersOfferComponent } from './careers-offer.component';
import { CareersDocumentsComponent } from './careers-documents.component';

/** Public careers portal: /careers/:company (company = Tenants.NormalizedName). */
const routes: Routes = [
  {
    path: ':company',
    component: CareersLayoutComponent,
    children: [
      { path: '', component: CareersJobsComponent },
      { path: 'jobs/:ref', component: CareersJobComponent },
      { path: 'login', component: CareersLoginComponent },
      { path: 'profile', component: CareersProfileComponent },
      { path: 'applications', component: CareersApplicationsComponent },
      { path: 'offers/:id', component: CareersOfferComponent },
      { path: 'documents', component: CareersDocumentsComponent },
      { path: 'privacy', component: CareersPrivacyComponent },
    ],
  },
  { path: '', pathMatch: 'full', redirectTo: '/authentication/login' },
];

@NgModule({
  declarations: [
    CareersLayoutComponent,
    CareersJobsComponent,
    CareersJobComponent,
    CareersLoginComponent,
    CareersProfileComponent,
    CareersApplicationsComponent,
    CareersPrivacyComponent,
    CareersOfferComponent,
    CareersDocumentsComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, TranslateModule, MaterialModule, SharedModule, RecruitmentCommonModule, RouterModule.forChild(routes)],
  providers: [DatePipe, provideNativeDateAdapter()],
})
export class CareersModule {}
