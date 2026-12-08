import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { CYCLE_STATUS_LABELS, EvalCycle, SaveEvalCycle } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** HR: list of evaluation cycles + create / edit. */
@Component({
  selector: 'app-e360-cycles-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
  <div class="e360-page">
    <div class="e360-header">
      <div>
        <h2>360 Evaluation · Cycles</h2>
        <div class="e360-sub">Create a cycle, generate participants from the job templates, launch, then close and publish.</div>
      </div>
      <div class="e360-row">
        <a class="e360-btn" routerLink="../templates">Job templates</a>
        <button class="e360-btn primary" (click)="newCycle()">+ New cycle</button>
      </div>
    </div>

    <div class="e360-alert error" *ngIf="error">{{ error.message }}</div>

    <div class="e360-card" *ngIf="editing">
      <h3>{{ editing.id ? 'Edit cycle' : 'New cycle' }}</h3>
      <div class="e360-grid">
        <div class="e360-field"><label>Name *</label><input [(ngModel)]="editing.name" maxlength="150" placeholder="e.g. Annual 360 - 2026" /></div>
        <div class="e360-field"><label>Start date *</label><input type="date" [(ngModel)]="editing.startDate" /></div>
        <div class="e360-field"><label>End date *</label><input type="date" [(ngModel)]="editing.endDate" /></div>
        <div class="e360-field">
          <label>Rating scale</label>
          <select [(ngModel)]="editing.ratingScale" [disabled]="editingStatus !== 'Draft'">
            <option [ngValue]="4">1 – 4</option><option [ngValue]="5">1 – 5</option><option [ngValue]="10">1 – 10</option>
          </select>
        </div>
        <div class="e360-field"><label>Anonymity threshold (min. responses)</label><input type="number" min="1" max="20" [(ngModel)]="editing.minRatersToShow" /></div>
      </div>
      <div class="e360-field" style="margin-top:12px"><label>Description / instructions for raters</label><textarea [(ngModel)]="editing.description" maxlength="1000"></textarea></div>
      <div class="e360-row" style="margin-top:12px">
        <label class="e360-check"><input type="checkbox" [(ngModel)]="editing.showResultsToEmployee" /> Employees can see their own summary after publishing</label>
        <span class="e360-spacer"></span>
        <button class="e360-btn" (click)="editing = null">Cancel</button>
        <button class="e360-btn primary" [disabled]="!valid" (click)="save()">Save</button>
      </div>
    </div>

    <div class="e360-card">
      <div class="e360-empty" *ngIf="!cycles.length">No cycles yet.</div>
      <div class="e360-table-wrap" *ngIf="cycles.length">
        <table class="e360-table">
          <thead><tr><th>Cycle</th><th>Period</th><th>Status</th><th class="e360-num">Participants</th><th>Completion</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let c of cycles">
              <td><a [routerLink]="['../cycles', c.id]"><strong>{{ c.name }}</strong></a></td>
              <td>{{ c.startDate | date:'dd/MM/yyyy' }} – {{ c.endDate | date:'dd/MM/yyyy' }}</td>
              <td><span class="e360-badge" [ngClass]="c.status">{{ statusLabel[c.status] }}</span></td>
              <td class="e360-num">{{ c.participantsCount }}</td>
              <td style="min-width:160px">
                <div class="e360-row"><div class="e360-bar" style="flex:1"><span [style.width.%]="c.completionPercent"></span></div>
                <span class="e360-muted">{{ c.submittedCount }}/{{ c.assignmentsCount }}</span></div>
              </td>
              <td class="e360-num">
                <button class="e360-btn small" *ngIf="c.status === 'Draft' || c.status === 'Active'" (click)="edit(c)">Edit</button>
                <a class="e360-btn small" [routerLink]="['../cycles', c.id]">Open</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>`,
})
export class CyclesListComponent implements OnInit {
  cycles: EvalCycle[] = [];
  editing: SaveEvalCycle | null = null;
  editingStatus: EvalCycle['status'] = 'Draft';
  error?: Eval360Error;
  statusLabel = CYCLE_STATUS_LABELS;

  constructor(private api: Evaluation360Service, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void { this.load(); }

  get valid(): boolean {
    const e = this.editing;
    return !!e && !!e.name.trim() && !!e.startDate && !!e.endDate && e.endDate >= e.startDate && e.minRatersToShow >= 1;
  }

  load(): void {
    this.api.getCycles().subscribe({ next: d => (this.cycles = d), error: e => (this.error = e) });
  }

  newCycle(): void {
    const today = new Date();
    const end = new Date(today.getTime() + 14 * 86400000);
    this.editingStatus = 'Draft';
    this.editing = {
      id: 0, name: '', description: '', startDate: toInput(today), endDate: toInput(end),
      ratingScale: 5, minRatersToShow: 3, showResultsToEmployee: true,
    };
  }

  edit(c: EvalCycle): void {
    this.editingStatus = c.status;
    this.editing = {
      id: c.id, name: c.name, description: c.description, startDate: c.startDate.substring(0, 10),
      endDate: c.endDate.substring(0, 10), ratingScale: c.ratingScale, minRatersToShow: c.minRatersToShow,
      showResultsToEmployee: c.showResultsToEmployee,
    };
  }

  save(): void {
    if (!this.editing) return;
    this.error = undefined;
    const isNew = !this.editing.id;
    this.api.saveCycle(this.editing).subscribe({
      next: id => {
        this.editing = null;
        if (isNew) this.router.navigate(['../cycles', id], { relativeTo: this.route });
        else this.load();
      },
      error: e => (this.error = e),
    });
  }
}

function toInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
