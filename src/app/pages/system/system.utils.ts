/** API dates are UTC without a zone ("2026-12-08T10:00:00"): read them as UTC so they show in local time. */
export function utc(value: string | null | undefined): Date | null {
  if (!value) return null;
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
}

/** Parses the audit "changes" JSON: [{ field, old, new }] */
export interface FieldChange {
  field: string;
  old: string | null;
  new: string | null;
}

export function parseChanges(json: string | null | undefined): FieldChange[] {
  try {
    const v = JSON.parse(json || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
