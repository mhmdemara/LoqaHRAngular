import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MyEvaluation, raterLabel } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** Employee: evaluations I have to fill (self, manager, peers, reports). */
@Component({
  selector: 'app-e360-my-evaluations',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
  <div class="e360-page">
    <div class="e360-header">
      <div>
        <h2>My 360 evaluations</h2>
        <div class="e360-sub">Your answers to colleagues are anonymous: they only see averages of a group of raters.</div>
      </div>
      <div class="e360-row">
        <a class="e360-btn" routerLink="../my-results">My results</a>
        <a class="e360-btn" routerLink="../team">My team</a>
      </div>
    </div>

    <div class="e360-alert error" *ngIf="error">{{ error.message }}</div>

    <div class="e360-grid" style="margin-bottom:16px" *ngIf="items.length">
      <div class="e360-stat"><div class="v">{{ pending }}</div><div class="l">To do</div></div>
      <div class="e360-stat"><div class="v">{{ items.length - pending }}</div><div class="l">Submitted</div></div>
    </div>

    <div class="e360-empty" *ngIf="loaded && !items.length">You have no open 360 evaluations.</div>

    <div class="e360-card" *ngFor="let group of groups">
      <h3>{{ group.cycle }} <span class="e360-muted" style="font-weight:400">· due {{ group.endDate | date:'dd/MM/yyyy' }}</span></h3>
      <div class="e360-table-wrap">
        <table class="e360-table">
          <thead><tr><th>Employee</th><th>Your relationship</th><th>Status</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let e of group.items">
              <td>
                <strong>{{ e.raterType === 'Self' ? 'Self evaluation' : e.employeeName }}</strong>
                <div class="e360-muted">{{ e.employeeJobName }}</div>
              </td>
              <td>{{ e.raterType === 'Self' ? 'Yourself' : label(e.raterType) }}</td>
              <td><span class="e360-badge" [ngClass]="e.status === 'Draft' ? 'Draft-assignment' : e.status">{{ e.status === 'Pending' ? 'Not started' : e.status }}</span></td>
              <td class="e360-num">
                <a class="e360-btn small" [ngClass]="{ primary: e.status !== 'Submitted' }" [routerLink]="['../evaluate', e.assignmentId]">
                  {{ e.status === 'Submitted' ? 'View' : e.status === 'Draft' ? 'Continue' : 'Start' }}
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>`,
})
export class MyEvaluationsComponent implements OnInit {
  items: MyEvaluation[] = [];
  groups: { cycle: string; endDate: string; items: MyEvaluation[] }[] = [];
  loaded = false;
  error?: Eval360Error;
  label = raterLabel;

  constructor(private api: Evaluation360Service) {}

  get pending(): number { return this.items.filter(i => i.status !== 'Submitted').length; }

  ngOnInit(): void {
    this.api.getMyEvaluations().subscribe({
      next: d => {
        this.items = d;
        this.loaded = true;
        const map = new Map<number, { cycle: string; endDate: string; items: MyEvaluation[] }>();
        d.forEach(i => {
          if (!map.has(i.cycleId)) map.set(i.cycleId, { cycle: i.cycleName, endDate: i.endDate, items: [] });
          map.get(i.cycleId)!.items.push(i);
        });
        this.groups = [...map.values()];
      },
      error: e => { this.error = e; this.loaded = true; },
    });
  }
}
