import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConditionField, ConditionFieldType, ValidateConditionResult } from '../workflow-ext.models';
import { WfError, WorkflowExtService } from '../../../services/business/workflow-ext.service';

interface Row {
  join: 'and' | 'or';
  field: string;
  op: string;
  value: string;
}

const OPS: Record<ConditionFieldType, { op: string; label: string }[]> = {
  number: [
    { op: '==', label: '=' }, { op: '!=', label: '≠' }, { op: '>', label: '>' }, { op: '>=', label: '≥' },
    { op: '<', label: '<' }, { op: '<=', label: '≤' }, { op: 'in', label: 'in list' }, { op: 'not in', label: 'not in list' },
  ],
  date: [
    { op: '==', label: 'on' }, { op: '>', label: 'after' }, { op: '>=', label: 'on or after' },
    { op: '<', label: 'before' }, { op: '<=', label: 'on or before' },
  ],
  text: [
    { op: '==', label: 'equals' }, { op: '!=', label: 'not equal' }, { op: 'contains', label: 'contains' },
    { op: 'startsWith', label: 'starts with' }, { op: 'in', label: 'in list' }, { op: 'not in', label: 'not in list' },
  ],
  enum: [{ op: '==', label: '=' }, { op: '!=', label: '≠' }, { op: 'in', label: 'in list' }, { op: 'not in', label: 'not in list' }],
  bool: [{ op: '==', label: 'is' }],
};

/**
 * Step condition editor for the workflow setup screen.
 *
 *   <app-wf-condition-builder [targetEntity]="workflowType.targetEntity"
 *                             [(condition)]="step.condition"></app-wf-condition-builder>
 *
 * Simple mode: rows "field operator value" joined by and / or (no brackets).
 * Advanced mode: free text (full syntax: brackets, arithmetic, Today ...), validated by the API.
 * Empty condition = the step always applies. Condition false at run time = the step is skipped.
 */
@Component({
  selector: 'app-wf-condition-builder',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './condition-builder.component.html',
  styleUrls: ['./condition-builder.component.scss'],
})
export class ConditionBuilderComponent implements OnChanges {
  @Input() targetEntity = '';
  @Input() condition: string | null | undefined = '';
  @Output() conditionChange = new EventEmitter<string>();
  /** Hide the "test against request #" box (e.g. when the user has no HR role). */
  @Input() allowTest = true;

  fields: ConditionField[] = [];
  rows: Row[] = [];
  advanced = false;
  text = '';

  validating = false;
  result?: ValidateConditionResult;
  error?: WfError;
  testId: number | null = null;

  private lastEmitted: string | null = null;

  constructor(private api: WorkflowExtService) {}

  ngOnChanges(ch: SimpleChanges): void {
    if (ch['targetEntity'] && this.targetEntity) {
      this.api.getConditionFields(this.targetEntity).subscribe({
        next: f => { this.fields = f; this.fromText(this.condition ?? ''); },
        error: e => (this.error = e),
      });
    }
    if (ch['condition'] && (this.condition ?? '') !== this.lastEmitted && this.fields.length) {
      this.fromText(this.condition ?? '');
    }
  }

  // ------------------------------------------------------------------ simple mode
  fieldOf(name: string): ConditionField | undefined { return this.fields.find(f => f.name === name); }

  opsFor(row: Row) { return OPS[this.fieldOf(row.field)?.type ?? 'text']; }

  isList(row: Row): boolean { return row.op === 'in' || row.op === 'not in'; }

  addRow(): void {
    const f = this.fields[0];
    this.rows.push({ join: 'and', field: f?.name ?? '', op: '==', value: f?.type === 'bool' ? 'true' : '' });
    this.changed();
  }

  removeRow(i: number): void { this.rows.splice(i, 1); this.changed(); }

  onFieldChange(row: Row): void {
    const f = this.fieldOf(row.field);
    if (!this.opsFor(row).some(o => o.op === row.op)) row.op = this.opsFor(row)[0].op;
    row.value = f?.type === 'bool' ? 'true' : f?.type === 'enum' ? f.options?.[0] ?? '' : '';
    this.changed();
  }

  changed(): void {
    this.text = this.toText(this.rows);
    this.result = undefined;
    this.emit(this.text);
  }

  // ------------------------------------------------------------------ advanced mode
  toggleAdvanced(): void {
    if (this.advanced) {
      const rows = this.parse(this.text);
      if (rows === null) {
        this.error = { message: 'This condition uses brackets or expressions that the simple editor can not show. Keep editing it in advanced mode.' };
        return;
      }
      this.rows = rows;
    } else {
      this.text = this.toText(this.rows);
    }
    this.error = undefined;
    this.advanced = !this.advanced;
  }

  onTextChange(): void { this.result = undefined; this.emit(this.text); }

  insertField(name: string): void {
    this.text = (this.text ? this.text.trimEnd() + ' ' : '') + name + ' ';
    this.onTextChange();
  }

  validate(): void {
    this.validating = true;
    this.error = undefined;
    this.api.validateCondition(this.targetEntity, this.text, this.testId).subscribe({
      next: r => { this.result = r; this.validating = false; },
      error: e => { this.error = e; this.validating = false; },
    });
  }

  clear(): void { this.rows = []; this.text = ''; this.result = undefined; this.emit(''); }

  testValues(): { key: string; value: unknown }[] {
    return Object.entries(this.result?.testValues ?? {}).map(([key, value]) => ({ key, value }));
  }

  // ------------------------------------------------------------------ text <-> rows
  private emit(v: string): void { this.lastEmitted = v; this.conditionChange.emit(v); }

  private fromText(text: string): void {
    this.text = text;
    const rows = this.parse(text);
    if (rows === null) { this.advanced = true; this.rows = []; }
    else { this.rows = rows; this.advanced = false; }
  }

  private toText(rows: Row[]): string {
    return rows
      .filter(r => r.field && r.op)
      .map((r, i) => (i === 0 ? '' : ` ${r.join} `) + `${r.field} ${r.op} ${this.literal(r)}`)
      .join('');
  }

  private literal(r: Row): string {
    const type = this.fieldOf(r.field)?.type ?? 'text';
    const one = (v: string) => {
      v = v.trim();
      if (type === 'number' && v !== '' && !isNaN(Number(v))) return v;
      if (type === 'bool') return v === 'false' ? 'false' : 'true';
      return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    };
    if (this.isList(r)) return '(' + r.value.split(',').map(x => x.trim()).filter(x => x !== '').map(one).join(', ') + ')';
    return one(r.value);
  }

  /** Parses "a op b and c op d ..." (no brackets). Returns null when the text is too complex for rows. */
  private parse(text: string): Row[] | null {
    const t = text.trim();
    if (!t) return [];
    const rows: Row[] = [];
    const re = /^\s*(?:(and|or|&&|\|\|)\s+)?([A-Za-z_][\w.]*)\s*(==|!=|>=|<=|>|<|not\s+in|in|contains|startsWith)\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\((?:[^()'"]|'[^']*'|"[^"]*")*\)|-?\d+(?:\.\d+)?|true|false)\s*/i;
    let rest = t;
    while (rest.length) {
      const m = re.exec(rest);
      if (!m || (rows.length === 0) !== !m[1]) return null;
      const field = this.fields.find(f => f.name.toLowerCase() === m[2].toLowerCase());
      if (!field) return null;
      const op = m[3].toLowerCase().replace(/\s+/, ' ') === 'startswith' ? 'startsWith' : m[3].toLowerCase().replace(/\s+/, ' ');
      let value = m[4];
      if (value.startsWith('(')) value = value.slice(1, -1).split(',').map(v => unquote(v.trim())).join(', ');
      else value = unquote(value);
      const join = (m[1] ?? 'and').toLowerCase();
      rows.push({ join: join === '||' || join === 'or' ? 'or' : 'and', field: field.name, op, value });
      rest = rest.slice(m[0].length);
    }
    return rows;
  }
}

function unquote(v: string): string {
  if ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"'))) return v.slice(1, -1).replace(/\\(.)/g, '$1');
  return v;
}
