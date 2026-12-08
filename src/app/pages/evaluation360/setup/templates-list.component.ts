import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { EvalJobName, EvalTemplateListItem, raterLabel } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** HR: evaluation templates per job + job coverage. */
@Component({
  selector: 'app-e360-templates-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
  <div class="e360-page">
    <div class="e360-header">
      <div>
        <h2>360 Evaluation · Job templates</h2>
        <div class="e360-sub">Each job gets a template: questions + who evaluates + weights. Applied automatically when a cycle is generated.</div>
      </div>
      <div class="e360-row">
        <a class="e360-btn" routerLink="../competencies">Competencies</a>
        <a class="e360-btn primary" routerLink="../templates/new">+ Template</a>
      </div>
    </div>

    <div class="e360-alert error" *ngIf="error">{{ error.message }}</div>
    <div class="e360-alert success" *ngIf="info">{{ info }}</div>

    <div class="e360-card">
      <h3>Templates</h3>
      <div class="e360-empty" *ngIf="!templates.length">No templates yet.</div>
      <div class="e360-table-wrap" *ngIf="templates.length">
        <table class="e360-table">
          <thead><tr><th>Name</th><th>Jobs</th><th>Rater groups</th><th class="e360-num">Questions</th><th class="e360-num">Weight</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let t of templates">
              <td>
                <a [routerLink]="['../templates', t.id]">{{ t.name }}</a>
                <span class="e360-badge" *ngIf="!t.isActive" style="margin-inline-start:6px">Inactive</span>
                <div class="e360-muted">{{ t.description }}</div>
              </td>
              <td><span class="e360-chip" *ngFor="let j of t.jobNames">{{ j }}</span></td>
              <td><span class="e360-chip" *ngFor="let r of t.raterTypes">{{ label(r) }}</span></td>
              <td class="e360-num">{{ t.questionsCount }}</td>
              <td class="e360-num" [style.color]="t.totalWeight === 100 ? null : 'var(--e360-danger)'">{{ t.totalWeight }}%</td>
              <td class="e360-num">
                <a class="e360-btn small" [routerLink]="['../templates', t.id]">Edit</a>
                <button class="e360-btn small danger" (click)="remove(t)">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="e360-card">
      <div class="e360-row">
        <h3 style="margin:0">Job coverage</h3>
        <span class="e360-spacer"></span>
        <span class="e360-muted">{{ uncovered }} of {{ jobs.length }} jobs without a template</span>
      </div>
      <div class="e360-table-wrap" style="margin-top:10px">
        <table class="e360-table">
          <thead><tr><th>Job</th><th class="e360-num">Employees</th><th>Template</th></tr></thead>
          <tbody>
            <tr *ngFor="let j of jobs">
              <td>{{ j.jobName }}</td>
              <td class="e360-num">{{ j.employeesCount }}</td>
              <td>
                <a *ngIf="j.templateId; else none" [routerLink]="['../templates', j.templateId]">{{ j.templateName }}</a>
                <ng-template #none><span class="e360-badge Closed">Not covered</span></ng-template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>`,
})
export class TemplatesListComponent implements OnInit {
  templates: EvalTemplateListItem[] = [];
  jobs: EvalJobName[] = [];
  error?: Eval360Error;
  info?: string;
  label = raterLabel;

  constructor(private api: Evaluation360Service) {}

  get uncovered(): number { return this.jobs.filter(j => !j.templateId).length; }

  ngOnInit(): void { this.load(); }

  load(): void {
    forkJoin({ t: this.api.getTemplates(), j: this.api.getJobNames() }).subscribe({
      next: r => { this.templates = r.t; this.jobs = r.j; },
      error: e => (this.error = e),
    });
  }

  remove(t: EvalTemplateListItem): void {
    if (!confirm(`Delete template "${t.name}"?`)) return;
    this.api.deleteTemplate(t.id).subscribe({
      next: m => { this.info = m; this.load(); },
      error: e => (this.error = e),
    });
  }
}
