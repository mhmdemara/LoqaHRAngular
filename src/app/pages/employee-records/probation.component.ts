import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ProbationController, ProbationCriterionController } from 'src/base/APIs/EmployeeRecordsController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { ProbationDetailsDialogComponent, ProbationEvaluateDialogComponent, ProbationStartDialogComponent } from './probation-dialogs.component';
import { Criterion, Probation, ProbationStatus, list } from './records.utils';

/** /employee-records/probation — probation periods (manager: direct reports, HR: everyone) and their evaluations. */
@Component({
  selector: 'app-probation',
  templateUrl: './probation.component.html',
  styleUrls: ['./records.scss'],
})
export class ProbationComponent implements OnInit {
  rows: Probation[] = [];
  criteria: Criterion[] = [];
  status: ProbationStatus | '' = 'InProgress';
  loading = false;
  readonly isHr: boolean;
  readonly statuses: ProbationStatus[] = ['InProgress', 'UnderReview', 'Confirmed', 'Terminated'];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
  }

  ngOnInit(): void {
    this.http.GET(ProbationCriterionController.getall).subscribe((r) => (this.criteria = list<Criterion>(r)));
    this.load();
  }

  load(): void {
    const params: any[] = this.status ? [{ key: 'status', value: this.status }] : [];
    this.loading = true;
    this.http.GET(ProbationController.list, params).subscribe((r) => {
      this.loading = false;
      this.rows = list<Probation>(r);
    });
  }

  /** elapsed share of the period, for the progress bar */
  progress(p: Probation): number {
    const elapsed = p.totalDays - Math.max(0, p.daysLeft + 1);
    return Math.max(0, Math.min(100, Math.round((100 * elapsed) / Math.max(1, p.totalDays))));
  }

  urgency(p: Probation): string {
    if (p.status !== 'InProgress') return '';
    return p.daysLeft < 0 ? 'late' : p.daysLeft <= 14 ? 'soon' : '';
  }

  evaluate(p: Probation): void {
    this.dialog.open(ProbationEvaluateDialogComponent, { data: { probation: p, criteria: this.criteria }, width: '680px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  details(p: Probation): void {
    this.http.GET(ProbationController.getById, [{ key: 'id', value: p.id }]).subscribe((r) => {
      if (!r.isSuccess) { this.alert.fromResponse(r); return; }
      this.dialog.open(ProbationDetailsDialogComponent, { data: r.data, width: '680px', maxWidth: '95vw' })
        .afterClosed().subscribe((changed) => changed && this.load());
    });
  }

  start(): void {
    this.dialog.open(ProbationStartDialogComponent, { width: '560px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }
}
