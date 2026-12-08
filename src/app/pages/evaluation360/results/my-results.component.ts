import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MyEvalResult } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/** Employee: published 360 results about me. */
@Component({
  selector: 'app-e360-my-results',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
  <div class="e360-page">
    <div class="e360-header">
      <div>
        <h2>My 360 results</h2>
        <div class="e360-sub">Summaries are shown once HR publishes the cycle. Individual answers are never shown.</div>
      </div>
      <a class="e360-btn" routerLink="../my-evaluations">My evaluations</a>
    </div>
    <div class="e360-alert error" *ngIf="error">{{ error.message }}</div>
    <div class="e360-empty" *ngIf="loaded && !items.length">No published results yet.</div>
    <div class="e360-card" *ngFor="let r of items">
      <div class="e360-row">
        <div>
          <h3 style="margin:0">{{ r.cycleName }}</h3>
          <div class="e360-sub">Published {{ r.publishedAt | date:'dd/MM/yyyy' }}</div>
        </div>
        <span class="e360-spacer"></span>
        <div class="e360-stat" style="min-width:120px; text-align:center">
          <div class="v">{{ r.finalScore != null ? (r.finalScore | number:'1.0-1') + '%' : '—' }}</div>
          <div class="l">Overall</div>
        </div>
        <a class="e360-btn primary" [routerLink]="['../report', r.participantId]">View report</a>
      </div>
    </div>
  </div>`,
})
export class MyResultsComponent implements OnInit {
  items: MyEvalResult[] = [];
  loaded = false;
  error?: Eval360Error;

  constructor(private api: Evaluation360Service) {}

  ngOnInit(): void {
    this.api.getMyResults().subscribe({
      next: d => { this.items = d; this.loaded = true; },
      error: e => { this.error = e; this.loaded = true; },
    });
  }
}
