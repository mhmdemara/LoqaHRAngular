import { Location } from '@angular/common';
import { Component, Injector, OnInit } from '@angular/core';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { EvalParticipantReport, raterKey } from '../../evaluation360.models';

/**
 * One employee's 360 report. The API decides the view:
 *  - HR / admin / direct manager -> full report
 *  - the employee                 -> anonymised summary (small groups merged / hidden)
 */
@Component({
  selector: 'app-e360-participant-report',
  templateUrl: './participant-report.component.html',
  styleUrls: ['./participant-report.component.scss'],
})
export class ParticipantReportComponent extends BaseService implements OnInit {
  r: EvalParticipantReport | null = null;
  loading = true;
  groupKeys: string[] = [];
  raterKey = raterKey;

  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private alert: AlertService,
    private location: Location,
    public directionService: DirectionService
  ) {
    super(injector);
  }

  ngOnInit(): void {
    const id = +(this.activatedRoute.snapshot.paramMap.get('participantId') ?? 0);
    this.httpService.GET(Evaluation360Controller.getReport(id)).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.r = res.data;
      this.groupKeys = this.r!.groups.filter((g) => !g.hidden).map((g) => g.group);
    });
  }

  isAr(): boolean {
    return this.directionService.lang === 'ar';
  }

  /** Hidden group names come as "Peer / Subordinate". */
  groupLabel(group: string): string[] {
    return group.split(' / ');
  }

  pct(v: number | null | undefined): number {
    if (v == null || !this.r) return 0;
    return Math.max(0, Math.min(100, (v / this.r.ratingScale) * 100));
  }

  gapClass(gap: number | null | undefined): string {
    if (gap == null) return '';
    return gap <= -0.5 ? 'text-error f-w-600' : gap >= 0.5 ? 'text-success f-w-600' : '';
  }

  back(): void {
    this.location.back();
  }

  print(): void {
    window.print();
  }
}
