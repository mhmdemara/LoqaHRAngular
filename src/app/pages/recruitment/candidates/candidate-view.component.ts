import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Candidate } from '../recruitment.models';

/** Read-only candidate profile (details page + application page). */
@Component({
  selector: 'app-rec-candidate-view',
  template: `
    <ng-container *ngIf="c">
      <dl class="rec-kv two">
        <dt>{{ 'recruitment.profile.email' | translate }}</dt><dd dir="ltr"><a [href]="'mailto:' + c.email">{{ c.email }}</a></dd>
        <dt>{{ 'recruitment.profile.mobile' | translate }}</dt><dd dir="ltr">{{ c.mobile || '—' }}</dd>
        <dt>{{ 'recruitment.profile.currentJobTitle' | translate }}</dt><dd>{{ c.currentJobTitle || '—' }}<ng-container *ngIf="c.currentEmployer"> · {{ c.currentEmployer }}</ng-container></dd>
        <dt>{{ 'recruitment.profile.experienceYears' | translate }}</dt><dd>{{ c.totalExperienceYears ?? '—' }}</dd>
        <dt>{{ 'recruitment.profile.expectedSalary' | translate }}</dt><dd>{{ (c.expectedSalary | number: '1.0-0') || '—' }}</dd>
        <dt>{{ 'recruitment.profile.noticePeriod' | translate }}</dt><dd>{{ c.noticePeriodDays ?? '—' }}</dd>
        <dt>{{ 'recruitment.profile.availability' | translate }}</dt><dd>{{ (c.availabilityDate | localizedDate: 'dd/MM/yyyy') || '—' }}</dd>
        <dt>{{ 'recruitment.profile.city' | translate }}</dt><dd>{{ c.city || '—' }}<ng-container *ngIf="c.country"> · {{ c.country }}</ng-container></dd>
        <dt>{{ 'recruitment.profile.nationality' | translate }}</dt><dd>{{ c.nationality || '—' }}</dd>
        <dt>{{ 'recruitment.common.source' | translate }}</dt><dd>{{ 'recruitment.enums.source.' + c.source | translate }}</dd>
        <ng-container *ngIf="c.linkedInUrl"><dt>LinkedIn</dt><dd dir="ltr"><a [href]="c.linkedInUrl" target="_blank" rel="noopener">{{ c.linkedInUrl }}</a></dd></ng-container>
        <dt>{{ 'recruitment.candidates.consent' | translate }}</dt><dd>{{ (c.consentAt | localizedDate: 'dd/MM/yyyy') || ('recruitment.candidates.noConsent' | translate) }}</dd>
      </dl>

      <h5 class="rec-section-title"><mat-icon>business_center</mat-icon>{{ 'recruitment.profile.experience' | translate }}</h5>
      <div class="rec-cv-line" *ngFor="let e of c.experiences">
        <strong>{{ e.position }}</strong> · {{ e.company }}
        <span class="ess-sub">{{ (e.fromDate | localizedDate: 'MM/yyyy') || '?' }} – {{ e.toDate ? (e.toDate | localizedDate: 'MM/yyyy') : ('recruitment.profile.present' | translate) }}</span>
        <p *ngIf="e.responsibilities">{{ e.responsibilities }}</p>
      </div>
      <div class="text-muted" *ngIf="!c.experiences.length">—</div>

      <h5 class="rec-section-title"><mat-icon>school</mat-icon>{{ 'recruitment.profile.education' | translate }}</h5>
      <div class="rec-cv-line" *ngFor="let e of c.educations">
        <strong>{{ e.degree }}</strong><ng-container *ngIf="e.major"> · {{ e.major }}</ng-container>
        <span class="ess-sub">{{ e.university }} {{ e.graduationYear }}<ng-container *ngIf="e.gpa"> · {{ e.gpa }}</ng-container></span>
      </div>
      <div class="text-muted" *ngIf="!c.educations.length">—</div>

      <h5 class="rec-section-title"><mat-icon>psychology</mat-icon>{{ 'recruitment.profile.skills' | translate }}</h5>
      <div class="rec-chips">
        <span class="ess-chip" *ngFor="let s of c.skills">{{ s.name }}<ng-container *ngIf="s.level"> · {{ s.level }}</ng-container>
          <small class="text-muted">({{ 'recruitment.enums.skillKind.' + s.kind | translate }})</small></span>
        <span class="text-muted" *ngIf="!c.skills.length">—</span>
      </div>

      <h5 class="rec-section-title"><mat-icon>attach_file</mat-icon>{{ 'recruitment.files.title' | translate }}</h5>
      <app-rec-files entity="Candidate" [entityId]="c.id" [files]="c.files" [canUpload]="canEdit" [canDelete]="canEdit"
        [categories]="['Cv', 'Certificate', 'ExperienceLetter', 'IdDocument', 'Other']" (changed)="changed.emit()"></app-rec-files>
    </ng-container>`,
})
export class CandidateViewComponent {
  @Input() c?: Candidate | null;
  @Input() canEdit = false;
  @Output() changed = new EventEmitter<void>();
}
