import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { WorkflowTypeController } from 'src/base/APIs/WorkflowTypeController';
import { HttpService } from 'src/base/services/http.service';

export type ConditionFieldType = 'number' | 'text' | 'date' | 'bool' | 'enum';

export interface ConditionField {
  name: string;
  type: ConditionFieldType;
  options?: string[] | null;
}

interface Row {
  join: 'and' | 'or';
  field: string;
  op: string;
  value: string;
}

/** Operators per field type -> translation key "workflow.condition.ops.<key>". */
const OPS: Record<ConditionFieldType, { op: string; key: string }[]> = {
  number: [
    { op: '==', key: 'eq' }, { op: '!=', key: 'neq' }, { op: '>', key: 'gt' }, { op: '>=', key: 'gte' },
    { op: '<', key: 'lt' }, { op: '<=', key: 'lte' }, { op: 'in', key: 'in' }, { op: 'not in', key: 'notIn' },
  ],
  date: [
    { op: '==', key: 'on' }, { op: '>', key: 'after' }, { op: '>=', key: 'onOrAfter' },
    { op: '<', key: 'before' }, { op: '<=', key: 'onOrBefore' },
  ],
  text: [
    { op: '==', key: 'eq' }, { op: '!=', key: 'neq' }, { op: 'contains', key: 'contains' },
    { op: 'startsWith', key: 'startsWith' }, { op: 'in', key: 'in' }, { op: 'not in', key: 'notIn' },
  ],
  enum: [{ op: '==', key: 'eq' }, { op: '!=', key: 'neq' }, { op: 'in', key: 'in' }, { op: 'not in', key: 'notIn' }],
  bool: [{ op: '==', key: 'is' }],
};

/**
 * Editor for WorkflowStep.Condition.
 *   <app-condition-builder [targetEntity]="form.value.targetEntity" [condition]="step.value.condition"
 *                          (conditionChange)="step.patchValue({ condition: $event })"></app-condition-builder>
 * Simple mode = rows "field operator value" joined by AND / OR. Advanced mode = free expression.
 * Empty condition = the step always applies; condition false at run time = the step is skipped.
 */
@Component({
  selector: 'app-condition-builder',
  templateUrl: './condition-builder.component.html',
  styleUrls: ['./condition-builder.component.scss'],
})
export class ConditionBuilderComponent implements OnChanges {
  @Input() targetEntity = '';
  @Input() condition: string | null | undefined = '';
  @Input() readonly = false;
  @Output() conditionChange = new EventEmitter<string>();

  private static cache = new Map<string, Observable<ConditionField[]>>();

  fields: ConditionField[] = [];
  rows: Row[] = [];
  advanced = false;
  text = '';
  testId: number | null = null;
  validating = false;
  result: { isValid: boolean; error?: string; testResult?: boolean | null; testValues?: Record<string, unknown> } | null = null;
  errorMessage = '';

  private lastEmitted: string | null = null;

  constructor(private http: HttpService) {}

  ngOnChanges(ch: SimpleChanges): void {
    if (ch['targetEntity'] && this.targetEntity) {
      this.loadFields().subscribe((f) => {
        this.fields = f;
        this.fromText(this.condition ?? '');
      });
    }
    if (ch['condition'] && (this.condition ?? '') !== this.lastEmitted && this.fields.length) {
      this.fromText(this.condition ?? '');
    }
  }

  // ------------------------------------------------------------------ simple mode
  fieldOf(name: string): ConditionField | undefined {
    return this.fields.find((f) => f.name === name);
  }

  opsFor(row: Row) {
    return OPS[this.fieldOf(row.field)?.type ?? 'text'];
  }

  isList(row: Row): boolean {
    return row.op === 'in' || row.op === 'not in';
  }

  addRow(): void {
    const f = this.fields[0];
    this.rows.push({ join: 'and', field: f?.name ?? '', op: '==', value: f?.type === 'bool' ? 'true' : '' });
    this.changed();
  }

  removeRow(i: number): void {
    this.rows.splice(i, 1);
    this.changed();
  }

  onFieldChange(row: Row): void {
    const f = this.fieldOf(row.field);
    if (!this.opsFor(row).some((o) => o.op === row.op)) row.op = this.opsFor(row)[0].op;
    row.value = f?.type === 'bool' ? 'true' : f?.type === 'enum' ? f.options?.[0] ?? '' : '';
    this.changed();
  }

  changed(): void {
    this.text = this.toText(this.rows);
    this.result = null;
    this.emit(this.text);
  }

  // ------------------------------------------------------------------ advanced
  toggleAdvanced(): void {
    this.errorMessage = '';
    if (this.advanced) {
      const rows = this.parse(this.text);
      if (rows === null) {
        this.errorMessage = 'workflow.condition.tooComplex';
        return;
      }
      this.rows = rows;
    } else {
      this.text = this.toText(this.rows);
    }
    this.advanced = !this.advanced;
  }

  onTextChange(): void {
    this.result = null;
    this.emit(this.text);
  }

  insertField(name: string): void {
    this.text = (this.text ? this.text.trimEnd() + ' ' : '') + name + ' ';
    this.onTextChange();
  }

  clear(): void {
    this.rows = [];
    this.text = '';
    this.result = null;
    this.emit('');
  }

  validate(): void {
    this.validating = true;
    this.errorMessage = '';
    this.http
      .POST(WorkflowTypeController.validateCondition, {
        targetEntity: this.targetEntity,
        condition: this.text,
        testEntityId: this.testId || null,
      })
      .subscribe((res) => {
        this.validating = false;
        if (res.isSuccess) this.result = res.data;
        else this.errorMessage = res.message;
      });
  }

  testValues(): { key: string; value: unknown }[] {
    return Object.entries(this.result?.testValues ?? {}).map(([key, value]) => ({ key, value }));
  }

  // ------------------------------------------------------------------ text <-> rows
  private loadFields(): Observable<ConditionField[]> {
    const cache = ConditionBuilderComponent.cache;
    if (!cache.has(this.targetEntity)) {
      cache.set(
        this.targetEntity,
        this.http
          .GET(WorkflowTypeController.getConditionFields, [{ key: 'targetEntity', value: this.targetEntity }])
          .pipe(map((r) => (r.isSuccess ? (r.data as ConditionField[]) : [])), shareReplay(1))
      );
    }
    return cache.get(this.targetEntity)!;
  }

  private emit(v: string): void {
    this.lastEmitted = v;
    this.conditionChange.emit(v);
  }

  private fromText(text: string): void {
    this.text = text;
    const rows = this.parse(text);
    if (rows === null) {
      this.advanced = true;
      this.rows = [];
    } else {
      this.rows = rows;
      this.advanced = false;
    }
  }

  private toText(rows: Row[]): string {
    return rows
      .filter((r) => r.field && r.op)
      .map((r, i) => (i === 0 ? '' : ` ${r.join} `) + `${r.field} ${r.op} ${this.literal(r)}`)
      .join('');
  }

  private literal(r: Row): string {
    const type = this.fieldOf(r.field)?.type ?? 'text';
    const one = (v: string) => {
      v = (v ?? '').toString().trim();
      if (type === 'number' && v !== '' && !isNaN(Number(v))) return v;
      if (type === 'bool') return v === 'false' ? 'false' : 'true';
      return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    };
    if (this.isList(r)) {
      return '(' + (r.value ?? '').split(',').map((x) => x.trim()).filter((x) => x !== '').map(one).join(', ') + ')';
    }
    return one(r.value);
  }

  /** Parses "a op b and c op d ..." (no brackets). Returns null when the expression is too complex. */
  private parse(text: string): Row[] | null {
    const t = (text ?? '').trim();
    if (!t) return [];
    const rows: Row[] = [];
    const re = /^\s*(?:(and|or|&&|\|\|)\s+)?([A-Za-z_][\w.]*)\s*(==|!=|>=|<=|>|<|not\s+in|in|contains|startsWith)\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\((?:[^()'"]|'[^']*'|"[^"]*")*\)|-?\d+(?:\.\d+)?|true|false)\s*/i;
    let rest = t;
    while (rest.length) {
      const m = re.exec(rest);
      if (!m || (rows.length === 0) !== !m[1]) return null;
      const field = this.fields.find((f) => f.name.toLowerCase() === m[2].toLowerCase());
      if (!field) return null;
      let op = m[3].toLowerCase().replace(/\s+/, ' ');
      if (op === 'startswith') op = 'startsWith';
      let value = m[4];
      value = value.startsWith('(')
        ? value.slice(1, -1).split(',').map((v) => unquote(v.trim())).join(', ')
        : unquote(value);
      const join = (m[1] ?? 'and').toLowerCase();
      rows.push({ join: join === '||' || join === 'or' ? 'or' : 'and', field: field.name, op, value });
      rest = rest.slice(m[0].length);
    }
    return rows;
  }
}

function unquote(v: string): string {
  if ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"'))) {
    return v.slice(1, -1).replace(/\\(.)/g, '$1');
  }
  return v;
}
