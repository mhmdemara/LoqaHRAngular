import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MaterialModule } from 'src/app/material.module';
import { SharedModule } from 'src/app/pages/shared/shared.module';
import { CompanySettingsController } from 'src/base/APIs/CompanySettingsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';

export type SettingKind = 'Bool' | 'Int' | 'Text' | 'Url' | 'Select' | 'TimeZone' | 'Secret';

export interface CompanySetting {
  key: string;
  group: string;
  kind: SettingKind;
  value: string | null;
  default: string;
  isCustom: boolean;
  hasValue: boolean;
  min?: number | null;
  max?: number | null;
  maxLength: number;
  options?: string[] | null;
  canGenerate: boolean;
}

/** Editable copy of a setting. */
interface Field extends CompanySetting {
  edit: any;          // bound value (boolean for Bool, number for Int, string otherwise)
  original: any;
  reset: boolean;     // back to the default on save
  secretOpen: boolean;
  secretValue: string;
  secretClear: boolean;
  generated: boolean;
  error?: string;
}

interface Group {
  id: string;
  fields: Field[];
  /** recruitment: target days per stage, shown as a compact grid */
  stageFields: Field[];
}

/** Common time zones; any other IANA / Windows id can be typed. */
export const TIME_ZONES = [
  'Asia/Riyadh', 'Asia/Dubai', 'Asia/Kuwait', 'Asia/Qatar', 'Asia/Bahrain', 'Asia/Muscat', 'Africa/Cairo',
  'Asia/Amman', 'Asia/Baghdad', 'Asia/Beirut', 'Africa/Casablanca', 'Africa/Tunis', 'Africa/Algiers',
  'Europe/Istanbul', 'Europe/London', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Manila', 'UTC',
];

const STAGE_PREFIX = 'Recruitment.Sla.';

/**
 * /settings/company — the settings of the signed-in admin's company. Every company keeps its own values;
 * a setting without a value uses the default shown under it. Secrets (ERP client secret, API keys) are
 * write-only: the server only tells whether one is stored.
 */
@Component({
  selector: 'app-company-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, MaterialModule, SharedModule],
  templateUrl: './company-settings.component.html',
  styleUrls: ['./company-settings.component.scss'],
})
export class CompanySettingsComponent implements OnInit {
  groups: Group[] = [];
  tab = 0;
  loading = true;
  saving = false;
  testing = false;
  erpResult: { ok: boolean; message: string } | null = null;
  readonly zones = TIME_ZONES;

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(CompanySettingsController.get).subscribe((r) => {
      this.loading = false;
      if (!this.alert.fromResponse(r)) return;
      const settings: CompanySetting[] = r.data?.settings ?? [];
      const order: string[] = r.data?.groups ?? [];
      this.groups = order.map((id) => {
        const all = settings.filter((s) => s.group === id).map((s) => this.toField(s));
        return {
          id,
          fields: all.filter((f) => !f.key.startsWith(STAGE_PREFIX)),
          stageFields: all.filter((f) => f.key.startsWith(STAGE_PREFIX)),
        };
      });
    });
  }

  private toField(s: CompanySetting): Field {
    const v = this.fromText(s.kind, s.value);
    return { ...s, edit: v, original: v, reset: false, secretOpen: false, secretValue: '', secretClear: false, generated: false };
  }

  private fromText(kind: SettingKind, text: string | null): any {
    if (kind === 'Bool') return text === 'true';
    if (kind === 'Int') return text === null || text === '' ? null : Number(text);
    return text ?? '';
  }

  private toText(f: Field): string {
    if (f.kind === 'Bool') return f.edit ? 'true' : 'false';
    if (f.kind === 'Int') return f.edit === null || f.edit === undefined ? '' : String(f.edit);
    return (f.edit ?? '').toString().trim();
  }

  stageOf(f: Field): string {
    return f.key.substring(STAGE_PREFIX.length);
  }

  /** i18n key of a setting: company.k.<Group>.<Name>.label / .hint (the dot in the key nests the JSON). */
  label(f: Field): string {
    return f.key.startsWith(STAGE_PREFIX) ? 'recruitment.stages.' + this.stageOf(f) : 'companySettings.k.' + f.key + '.label';
  }

  hint(f: Field): string {
    return 'companySettings.k.' + f.key + '.hint';
  }

  defaultText(f: Field): string {
    if (f.kind === 'Bool') return f.default === 'true' ? 'companySettings.on' : 'companySettings.off';
    if (f.kind === 'Select') return 'companySettings.opt.' + f.key + '.' + f.default;
    return f.default === '' ? 'companySettings.empty' : f.default;
  }

  changed(f: Field): boolean {
    if (f.kind === 'Secret') return f.secretClear || (f.secretOpen && f.secretValue.trim() !== '');
    return f.reset || this.toText(f) !== this.toText({ ...f, edit: f.original } as Field);
  }

  get dirtyCount(): number {
    return this.groups.reduce((n, g) => n + [...g.fields, ...g.stageFields].filter((f) => this.changed(f)).length, 0);
  }

  groupDirty(g: Group): boolean {
    return [...g.fields, ...g.stageFields].some((f) => this.changed(f));
  }

  groupHasError(g: Group): boolean {
    return [...g.fields, ...g.stageFields].some((f) => !!f.error);
  }

  /** Back to the default (applied on save). */
  resetToDefault(f: Field): void {
    if (f.kind === 'Secret') {
      f.secretClear = true;
      f.secretOpen = false;
      f.secretValue = '';
    } else {
      f.edit = this.fromText(f.kind, f.default);
      f.reset = true;
    }
    f.error = undefined;
  }

  onEdit(f: Field): void {
    f.reset = false;
    f.error = undefined;
  }

  openSecret(f: Field): void {
    f.secretOpen = true;
    f.secretClear = false;
    f.secretValue = '';
    f.generated = false;
  }

  cancelSecret(f: Field): void {
    f.secretOpen = false;
    f.secretClear = false;
    f.secretValue = '';
    f.generated = false;
    f.error = undefined;
  }

  /** A random API key (shown once: the ERP team must copy it now). */
  generate(f: Field): void {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    f.secretValue = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    f.secretOpen = true;
    f.secretClear = false;
    f.generated = true;
    f.error = undefined;
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text).then(() => this.alert.success('companySettings.copied'));
  }

  save(): void {
    const values: Record<string, string | null> = {};
    const reset: string[] = [];
    for (const g of this.groups) {
      for (const f of [...g.fields, ...g.stageFields]) {
        f.error = undefined;
        if (!this.changed(f)) continue;
        if (f.kind === 'Secret') {
          if (f.secretClear) reset.push(f.key);
          else values[f.key] = f.secretValue.trim();
        } else if (f.reset) {
          reset.push(f.key);
        } else {
          values[f.key] = this.toText(f);
        }
      }
    }
    if (!Object.keys(values).length && !reset.length) return;

    this.saving = true;
    this.http.POST(CompanySettingsController.save, { values, reset }).subscribe((r) => {
      this.saving = false;
      if (r.isSuccess) {
        this.alert.success('shared.savedSuccessfully');
        this.erpResult = null;
        this.load();
        return;
      }
      const errors: { key: string; message: string }[] = Array.isArray(r.data) ? r.data : [];
      if (!errors.length) {
        this.alert.fromResponse(r);
        return;
      }
      for (const e of errors) {
        const f = this.find(e.key);
        if (f) f.error = e.message;
      }
      const first = this.groups.findIndex((g) => this.groupHasError(g));
      if (first >= 0) this.tab = first;
      this.alert.error('companySettings.fixErrors');
    });
  }

  private find(key: string): Field | undefined {
    for (const g of this.groups) {
      const f = [...g.fields, ...g.stageFields].find((x) => x.key.toLowerCase() === key.toLowerCase());
      if (f) return f;
    }
    return undefined;
  }

  testErp(g: Group): void {
    if (this.groupDirty(g)) {
      this.alert.info('companySettings.erp.saveFirst');
      return;
    }
    this.testing = true;
    this.erpResult = null;
    this.http.POST(CompanySettingsController.testErp, {}).subscribe((r) => {
      this.testing = false;
      this.erpResult = { ok: !!r.isSuccess, message: r.isSuccess ? 'companySettings.erp.connected' : r.message || 'errorMsg.general' };
    });
  }

  discard(): void {
    this.load();
  }
}
