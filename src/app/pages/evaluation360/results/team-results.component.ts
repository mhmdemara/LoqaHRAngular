import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CYCLE_STATUS_LABELS, TeamEvalResult } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** Manager: 360 progress and results of direct reports. */
@Component({
  selector: 'app-e360-team-results',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
  <div class="e360-page">
    <div class="e360-header">
      <div>
        <h2>My team · 360 results</h2>
        <div class="e360-sub">Progress while the cycle is active; full reports once HR closes the cycle.</div>
      </div>
      <div class="e360-row">
        <select class="e360-input" [(ngModel)]="cycleId" (ngModelChange)="applyFilter()">
          <option [ngValue]="0">All cycles</option>
          <option *ngFor="let c of cycles" [ngValue]="c.id">{{ c.name }}</option>
        </select>
        <a class="e360-btn" routerLink="../my-evaluations">My evaluations</a>
      </div>
    </div>
    <div class="e360-alert error" *ngIf="error">{{ error.message }}</div>
    <div class="e360-empty" *ngIf="loaded && !rows.length">No team members in 360 cycles.</div>
    <div class="e360-card" *ngIf="rows.length">
      <div class="e360-table-wrap">
        <table class="e360-table">
          <thead><tr><th>Employee</th><th>Cycle</th><th>Raters</th><th class="e360-num">Score</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let r of rows">
              <td><strong>{{ r.employeeName }}</strong><div class="e360-muted">{{ r.jobName }}</div></td>
              <td>{{ r.cycleName }} <span class="e360-badge" [ngClass]="r.cycleStatus">{{ statusLabel[r.cycleStatus] }}</span></td>
              <td style="min-width:140px">
                <div class="e360-row"><div class="e360-bar" style="flex:1"><span [style.width.%]="r.totalRaters ? r.submittedRaters * 100 / r.totalRaters : 0"></span></div>
                <span class="e360-muted">{{ r.submittedRaters }}/{{ r.totalRaters }}</span></div>
              </td>
              <td class="e360-num">{{ r.finalScore != null ? (r.finalScore | number:'1.0-1') + '%' : '—' }}</td>
              <td class="e360-num">
                <a class="e360-btn small" *ngIf="r.cycleStatus === 'Closed' || r.cycleStatus === 'Published'" [routerLink]="['../report', r.participantId]">Report</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>`,
})
export class TeamResultsComponent implements OnInit {
  all: TeamEvalResult[] = [];
  rows: TeamEvalResult[] = [];
  cycles: { id: number; name: string }[] = [];
  cycleId = 0;
  loaded = false;
  error?: Eval360Error;
  statusLabel = CYCLE_STATUS_LABELS;

  constructor(private api: Evaluation360Service) {}

  ngOnInit(): void {
    this.api.getTeamResults().subscribe({
      next: d => {
        this.all = d;
        const seen = new Map<number, string>();
        d.forEach(r => seen.set(r.cycleId, r.cycleName));
        this.cycles = [...seen].map(([id, name]) => ({ id, name }));
        this.cycleId = this.cycles[0]?.id ?? 0;
        this.applyFilter();
        this.loaded = true;
      },
      error: e => { this.error = e; this.loaded = true; },
    });
  }

  applyFilter(): void {
    this.rows = this.cycleId ? this.all.filter(r => r.cycleId === this.cycleId) : this.all;
  }
}
