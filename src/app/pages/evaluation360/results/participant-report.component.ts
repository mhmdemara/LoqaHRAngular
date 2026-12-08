import { CommonModule, Location } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EvalParticipantReport, raterLabel } from '../evaluation360.models';
import { Eval360Error, Evaluation360Service } from '../evaluation360.service';

/**
 * One employee's 360 report. The API decides the view:
 *  - HR / admin / direct manager -> full report (all rater groups)
 *  - the employee himself         -> anonymised summary (small groups merged/hidden)
 */
@Component({
  selector: 'app-e360-participant-report',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './participant-report.component.html',
  styleUrls: ['./participant-report.component.scss'],
})
export class ParticipantReportComponent implements OnInit {
  r?: EvalParticipantReport;
  error?: Eval360Error;
  groupKeys: string[] = [];
  label = raterLabel;

  constructor(private api: Evaluation360Service, private route: ActivatedRoute, private location: Location) {}

  ngOnInit(): void {
    const id = +(this.route.snapshot.paramMap.get('participantId') ?? 0);
    this.api.getReport(id).subscribe({
      next: r => {
        this.r = r;
        this.groupKeys = r.groups.filter(g => !g.hidden).map(g => g.group);
      },
      error: e => (this.error = e),
    });
  }

  back(): void { this.location.back(); }

  print(): void { window.print(); }

  pct(v: number | null | undefined): number {
    if (v == null || !this.r) return 0;
    return Math.max(0, Math.min(100, (v / this.r.ratingScale) * 100));
  }

  gapClass(gap: number | null | undefined): string {
    if (gap == null) return '';
    if (gap <= -0.5) return 'neg';
    if (gap >= 0.5) return 'pos';
    return '';
  }
}
