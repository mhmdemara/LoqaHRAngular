import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Inject, OnInit, Optional } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConditionBuilderComponent } from '../condition/condition-builder.component';
import { UserLookup } from '../workflow-ext.models';
import { WF_API_BASE, WfError, WorkflowExtService, toError } from '../../../services/business/workflow-ext.service';

interface WorkflowTypeDto { id: number; name: string; targetEntity: string; isActive: boolean; workflowSteps?: StepDto[]; }
interface StepDto { stepOrder: number; isFinalStep: boolean; role?: string | null; specificUserId?: number | null; managerLevel?: number | null; condition?: string | null; }
interface EditStep extends StepDto { approver: 'manager' | 'role' | 'user'; userName?: string; userSearch?: string; userResults?: UserLookup[]; }

/**
 * Optional ready screen to edit the steps of a workflow type, with the condition builder per step.
 * Uses the existing endpoints (WorkflowType/getAll, getById, create). Saving creates a new version;
 * requests already running keep their version.
 */
@Component({
  selector: 'app-wf-steps-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, ConditionBuilderComponent],
  templateUrl: './workflow-steps-editor.component.html',
})
export class WorkflowStepsEditorComponent implements OnInit {
  types: WorkflowTypeDto[] = [];
  selected?: WorkflowTypeDto;
  steps: EditStep[] = [];
  error?: WfError;
  info?: string;
  saving = false;

  private readonly root: string;

  constructor(private http: HttpClient, private api: WorkflowExtService, @Optional() @Inject(WF_API_BASE) base: string | null) {
    this.root = (base ?? '').replace(/\/+$/, '') + '/api/v1/WorkflowType/';
  }

  ngOnInit(): void {
    this.http.get<{ data: WorkflowTypeDto[] }>(this.root + 'getAll').subscribe({
      next: r => (this.types = r.data ?? []),
      error: e => (this.error = toError(e)),
    });
  }

  select(id: number, keepMessages = false): void {
    if (!keepMessages) this.info = this.error = undefined;
    this.http.get<{ isSuccess: boolean; message: string; data: WorkflowTypeDto }>(this.root + 'getById', { params: { id } }).subscribe({
      next: r => {
        if (!r.isSuccess) { this.error = { message: r.message }; return; }
        this.selected = r.data;
        this.steps = (r.data.workflowSteps ?? []).map(s => ({
          ...s,
          approver: s.specificUserId ? 'user' : s.role ? 'role' : 'manager',
          managerLevel: s.managerLevel ?? 1,
          userName: s.specificUserId ? `User #${s.specificUserId}` : undefined,
        }));
      },
      error: e => (this.error = toError(e)),
    });
  }

  add(): void {
    this.steps.forEach(s => (s.isFinalStep = false));
    this.steps.push({ stepOrder: this.steps.length + 1, isFinalStep: true, approver: 'manager', managerLevel: 1, condition: '' });
  }

  remove(i: number): void {
    this.steps.splice(i, 1);
    this.renumber();
  }

  move(i: number, d: number): void {
    const j = i + d;
    if (j < 0 || j >= this.steps.length) return;
    [this.steps[i], this.steps[j]] = [this.steps[j], this.steps[i]];
    this.renumber();
  }

  searchUser(s: EditStep): void {
    if ((s.userSearch ?? '').trim().length < 2) return;
    this.api.searchUsers(s.userSearch!.trim()).subscribe({ next: r => (s.userResults = r), error: e => (this.error = e) });
  }

  pickUser(s: EditStep, u: UserLookup): void {
    s.specificUserId = u.id;
    s.userName = u.name;
    s.userResults = [];
    s.userSearch = '';
  }

  save(): void {
    if (!this.selected) return;
    this.saving = true;
    this.error = this.info = undefined;
    const body = {
      typeId: this.selected.id,
      workflowSteps: this.steps.map(s => ({
        stepOrder: s.stepOrder,
        isFinalStep: s.isFinalStep,
        managerLevel: s.approver === 'manager' ? s.managerLevel ?? 1 : null,
        role: s.approver === 'role' ? (s.role ?? '').trim() : null,
        specificUserId: s.approver === 'user' ? s.specificUserId ?? null : null,
        condition: (s.condition ?? '').trim() || null,
      })),
    };
    this.http.post<{ isSuccess: boolean; message: string; data: unknown }>(this.root + 'create', body).subscribe({
      next: r => {
        this.saving = false;
        if (!r.isSuccess) { this.error = { message: r.message, details: Array.isArray(r.data) ? r.data.map(String) : undefined }; return; }
        this.info = 'Saved as a new version. Running requests keep their current steps.';
        this.select(this.selected!.id, true);
      },
      error: e => { this.saving = false; this.error = toError(e); },
    });
  }

  private renumber(): void {
    this.steps.forEach((s, i) => { s.stepOrder = i + 1; s.isFinalStep = i === this.steps.length - 1; });
  }
}
