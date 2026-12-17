import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import type { ReportConfig, ReportFilter } from '../report/analytics/reports.models';

/**
 * Dashboard drill-down: every number on a dashboard can open the records it was counted from.
 *
 * - Operational numbers (pending approvals, today's attendance, a request type…) open the list screen that
 *   owns them, with the same filter (`DrillLink.route` + `query`).
 * - HR numbers (headcount, joiners, leavers, leave days, applications, training…) open the report builder
 *   on the matching dataset with the same filters (`recordsLink`): the rows behind the number, which can be
 *   refined, saved or exported.
 */
export interface DrillLink {
  route: string;
  query?: Record<string, string | number | null | undefined>;
}

/** Chart click: index of the category (bar / point) and of the series. */
export interface DashPick {
  index: number;
  series: number;
}

/** Default columns per dataset (what a person checking a number wants to see first). */
export const COLUMNS: Record<string, string[]> = {
  employees: ['code', 'name', 'jobTitle', 'department', 'team', 'manager', 'startDate'],
  separations: ['code', 'name', 'department', 'exitDate', 'exitReason', 'exitKind', 'yearsOfService'],
  contracts: ['code', 'name', 'department', 'kind', 'startDate', 'endDate', 'status'],
  leaves: ['code', 'name', 'department', 'leaveType', 'fromDate', 'toDate', 'days', 'status'],
  training: ['code', 'name', 'department', 'title', 'provider', 'hours', 'completedOn'],
  penalties: ['code', 'name', 'department', 'violation', 'penaltyType', 'amount', 'effectiveDate', 'status'],
  applications: ['applicationNumber', 'candidate', 'opening', 'department', 'source', 'stage', 'appliedAt', 'stageChangedAt'],
};

/** What the builder receives in `?drill=`: a title for the banner and the report to run. */
export interface DrillSpec {
  title: string;
  /** where the user came from, for the "back to the dashboard" button */
  back?: string;
  config: Partial<ReportConfig>;
}

const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function encodeDrill(spec: DrillSpec): string {
  return b64(JSON.stringify(spec));
}

export function decodeDrill(raw: string | null | undefined): DrillSpec | null {
  if (!raw) return null;
  try {
    const spec = JSON.parse(unb64(raw)) as DrillSpec;
    return spec && spec.config?.dataset ? spec : null;
  } catch {
    return null;
  }
}

/**
 * The records behind a number, in the report builder.
 * @param title  shown on top of the records ("Leave days · Annual leave · this month")
 * @param dataset employees | separations | contracts | leaves | training | penalties | applications
 * @param fields columns to show (the first ones of the dataset when empty)
 * @param filters the same conditions the dashboard counted with (the period included, as visible filters)
 */
export function recordsLink(
  title: string,
  dataset: string,
  filters: ReportFilter[] = [],
  fields: string[] = COLUMNS[dataset] ?? [],
): DrillLink {
  const spec: DrillSpec = {
    title,
    back: location.pathname + location.search,
    config: { dataset, fields, filters },
  };
  return { route: '/reports/builder', query: { drill: encodeDrill(spec) } };
}

/** Filter helpers (builder operators). */
export const eq = (field: string, value: string | number): ReportFilter => ({ field, op: 'eq', value: String(value) });
export const isTrue = (field: string): ReportFilter => ({ field, op: 'true' });
export const between = (field: string, from: string, to: string): ReportFilter => ({ field, op: 'between', value: from, value2: to });
export const gte = (field: string, value: string): ReportFilter => ({ field, op: 'gte', value });
export const lte = (field: string, value: string): ReportFilter => ({ field, op: 'lte', value });
/** a record that overlaps the period (a leave from 28/2 to 3/3 counts in March) */
export const overlaps = (fromField: string, toField: string, from: string, to: string): ReportFilter[] => [lte(fromField, to), gte(toField, from)];

/**
 * "Source: <what> · Show records" under a dashboard panel, so every panel says where its numbers come from
 * and opens them.
 */
@Component({
  selector: 'app-dash-source',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule],
  template: `
    <div class="ds">
      <i-tabler name="database" class="ds__icon" aria-hidden="true"></i-tabler>
      <span class="ds__label">{{ 'dash.source.label' | translate }}: {{ label }}</span>
      @if (hint) { <span class="ds__hint">{{ hint }}</span> }
      @if (link) {
        <a class="ds__go" [routerLink]="link.route" [queryParams]="link.query">
          {{ (action || 'dash.source.open') | translate }}
          <i-tabler name="arrow-up-right" class="ds__arrow" aria-hidden="true"></i-tabler>
        </a>
      }
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      .ds { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; padding-top: 10px; margin-top: auto;
        border-top: 1px dashed var(--brand-border-soft, #e5e7eb); font-size: 12.5px; color: var(--brand-text-muted); }
      .ds__icon { width: 15px; height: 15px; flex: none; }
      .ds__label { flex: 1; min-width: 0; }
      .ds__hint { width: 100%; order: 3; color: var(--brand-text-subtle, var(--brand-text-muted)); }
      .ds__go { display: inline-flex; align-items: center; gap: 2px; font-weight: 600; color: var(--brand-primary); text-decoration: none;
        padding: 2px 6px; border-radius: 6px; }
      .ds__go:hover { background: color-mix(in srgb, var(--brand-primary) 8%, transparent); }
      .ds__go:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 1px; }
      .ds__arrow { width: 14px; height: 14px; }
      :host-context([dir='rtl']) .ds__arrow { transform: scaleX(-1); }
    `,
  ],
})
export class DashSourceComponent {
  /** e.g. "Leave requests (approved)" */
  @Input() label = '';
  /** e.g. "Click a bar to see its records" */
  @Input() hint = '';
  @Input() link: DrillLink | null = null;
  /** translation key of the link text (default "Show records") */
  @Input() action = '';
}
