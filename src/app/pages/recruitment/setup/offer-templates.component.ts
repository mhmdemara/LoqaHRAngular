import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { OfferTemplate } from '../recruitment.models';

const SAMPLE: Record<string, string> = {
  CompanyName: 'Acme Co', OfferNumber: 'OFR-2026-0001', OfferDate: '01/12/2026', CandidateName: 'Sara Ali', JobTitle: 'Senior Sales Representative',
  Department: 'SALES', Branch: 'Cairo', Grade: 'G5', ReportingManager: 'Mona Manager', EmploymentType: 'Full time', WorkLocation: 'Cairo',
  JoiningDate: '01/01/2027', BasicSalary: '9,000', HousingAllowance: '1,500', TransportationAllowance: '500', OtherAllowances: '0',
  GrossSalary: '11,000', Benefits: 'Medical insurance', ProbationMonths: '3', ContractDurationMonths: '12', WorkingHours: 'Sun - Thu, 9:00 - 17:00',
  ExpiryDate: '10/12/2026', Version: '1',
};

/** HR: offer letter templates (HTML + {{Placeholders}}, English and Arabic). */
@Component({
  selector: 'app-rec-offer-templates',
  template: `
    <app-page-header subtitleKey="recruitment.setup.offerSubtitle">
      <button mat-flat-button color="primary" (click)="newTemplate()"><mat-icon>add</mat-icon> {{ 'recruitment.setup.addTemplate' | translate }}</button>
    </app-page-header>
    <div class="rec-form-layout reverse">
      <div class="rec-form-side">
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="rec-file cursor-pointer" *ngFor="let t of templates" (click)="select(t)" [class.rec-selected]="t.id === current?.id">
              <mat-icon class="rec-file-icon">description</mat-icon>
              <div class="rec-file-body"><span class="f-w-600">{{ t.name }}</span>
                <span class="ess-sub">{{ (t.isDefault ? 'recruitment.setup.default' : t.isActive ? 'statuses.Active' : 'statuses.InActive') | translate }}</span></div>
            </div>
          </mat-card-content>
        </mat-card>
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="ess-card-title"><mat-icon>data_object</mat-icon>{{ 'recruitment.setup.placeholders' | translate }}</div>
            <p class="ess-sub">{{ 'recruitment.setup.placeholdersHint' | translate }}</p>
            <div class="rec-chips"><button type="button" class="ess-chip rec-chip-btn" *ngFor="let p of placeholders" (click)="insert(p)">{{ ph(p) }}</button></div>
          </mat-card-content>
        </mat-card>
      </div>
      <div class="rec-form-main" *ngIf="current">
        <mat-card class="cardWithShadow theme-card ess-card">
          <mat-card-content>
            <div class="ess-form-grid">
              <mat-form-field appearance="outline"><mat-label>{{ 'recruitment.common.name' | translate }}</mat-label><input matInput [(ngModel)]="current.name" maxlength="150" /></mat-form-field>
              <div class="rec-toggle-row">
                <mat-slide-toggle color="primary" [(ngModel)]="current.isDefault">{{ 'recruitment.setup.makeDefault' | translate }}</mat-slide-toggle>
                <mat-slide-toggle color="primary" [(ngModel)]="current.isActive" [disabled]="current.isDefault">{{ 'statuses.Active' | translate }}</mat-slide-toggle>
              </div>
            </div>
            <mat-button-toggle-group [value]="lang" (change)="lang = $event.value" class="m-b-12">
              <mat-button-toggle value="en">English</mat-button-toggle>
              <mat-button-toggle value="ar">العربية</mat-button-toggle>
            </mat-button-toggle-group>
            <div class="rec-template-editor">
              <mat-form-field appearance="outline" class="w-100">
                <mat-label>HTML ({{ lang === 'ar' ? 'العربية' : 'English' }})</mat-label>
                <textarea #body matInput rows="18" class="rec-code" [dir]="lang === 'ar' ? 'rtl' : 'ltr'"
                  [ngModel]="lang === 'ar' ? current.bodyAr : current.bodyEn" (ngModelChange)="setBody($event)"></textarea>
              </mat-form-field>
              <div class="rec-letter-preview" [dir]="lang === 'ar' ? 'rtl' : 'ltr'">
                <div class="ess-sub m-b-8">{{ 'recruitment.setup.preview' | translate }}</div>
                <div class="rec-letter" [innerHTML]="preview"></div>
              </div>
            </div>
            <div class="ess-form-actions">
              <button mat-stroked-button color="warn" *ngIf="current.id && !current.isDefault" (click)="remove()"><mat-icon>delete</mat-icon>{{ 'actions.delete' | translate }}</button>
              <button mat-flat-button color="primary" (click)="save()"><mat-icon>save</mat-icon>{{ 'actions.save' | translate }}</button>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>`,
})
export class OfferTemplatesComponent implements OnInit {
  @ViewChild('body') body?: ElementRef<HTMLTextAreaElement>;
  templates: OfferTemplate[] = [];
  placeholders: string[] = [];
  current?: OfferTemplate;
  lang: 'en' | 'ar' = 'en';

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.http.GET(RecruitmentController.offerPlaceholders).subscribe((r) => (this.placeholders = r.data ?? []));
    this.load();
  }

  load(selectId?: number): void {
    this.http.GET(RecruitmentController.offerTemplates).subscribe((res) => {
      if (!this.alert.fromResponse(res)) return;
      this.templates = res.data ?? [];
      const t = this.templates.find((x) => x.id === (selectId ?? this.current?.id)) ?? this.templates[0];
      if (t) this.select(t);
    });
  }

  select(t: OfferTemplate): void { this.current = { ...t }; }

  ph(p: string): string { return '{' + '{' + p + '}' + '}'; }

  newTemplate(): void {
    const base = this.templates.find((t) => t.isDefault);
    this.current = { id: 0, name: '', bodyEn: base?.bodyEn ?? '', bodyAr: base?.bodyAr ?? '', isDefault: false, isActive: true };
  }

  setBody(v: string): void {
    if (!this.current) return;
    if (this.lang === 'ar') this.current.bodyAr = v; else this.current.bodyEn = v;
  }

  insert(p: string): void {
    const el = this.body?.nativeElement;
    const text = `{{${p}}}`;
    const cur = (this.lang === 'ar' ? this.current?.bodyAr : this.current?.bodyEn) ?? '';
    const pos = el ? el.selectionStart : cur.length;
    this.setBody(cur.slice(0, pos) + text + cur.slice(pos));
    setTimeout(() => { el?.focus(); el?.setSelectionRange(pos + text.length, pos + text.length); });
  }

  get preview(): string {
    const src = (this.lang === 'ar' ? this.current?.bodyAr : this.current?.bodyEn) ?? '';
    return src.replace(/\{\{\s*([A-Za-z]+)\s*\}\}/g, (_, k) => (SAMPLE[k] ?? '').replace(/[<>&]/g, ''));
  }

  save(): void {
    if (!this.current) return;
    this.http.POST(RecruitmentController.saveOfferTemplate, this.current).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.load(res.data);
    });
  }

  async remove(): Promise<void> {
    if (!this.current || !(await this.alert.confirm('recruitment.setup.confirmDeleteTemplate', { name: this.current.name }, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deleteOfferTemplate(this.current.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) { this.current = undefined; this.load(); }
    });
  }
}
