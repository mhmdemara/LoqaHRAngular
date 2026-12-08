import { Component, OnInit } from '@angular/core';
import { WorkflowAnalyticsController } from 'src/base/APIs/WorkflowAnalyticsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';

interface TypeStats {
  targetEntity: string;
  displayName: string;
  requests: number;
  approved: number;
  rejected: number;
  pending: number;
  avgHoursToDecision?: number;
  medianHoursToDecision?: number;
  onTimePercent?: number;
  overdueNow: number;
  escalations: number;
}

interface ApproverStats {
  userId: number;
  name?: string;
  decided: number;
  avgHours?: number;
  onTimePercent?: number;
  pendingNow: number;
  overdueNow: number;
}

interface OverdueStep {
  stepInstanceId: number;
  targetEntity: string;
  displayName: string;
  targetEntityId: number;
  requesterName?: string;
  assignedTo?: string;
  waitingSince: string;
  dueAt: string;
  hoursOverdue: number;
  escalationCount: number;
  escalatedFrom?: string;
}

interface Analytics {
  from: string;
  to: string;
  requests: number;
  approved: number;
  rejected: number;
  pending: number;
  cancelled: number;
  avgHoursToDecision?: number;
  avgHoursPerStep?: number;
  onTimePercent?: number;
  overdueNow: number;
  escalations: number;
  byType: TypeStats[];
  approvers: ApproverStats[];
  overdue: OverdueStep[];
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * /system/workflow-analytics — how long approvals take, time-limit (SLA) compliance, escalations,
 * and the steps past their time limit right now.
 */
@Component({
  selector: 'app-workflow-analytics',
  templateUrl: './workflow-analytics.component.html',
  styleUrls: ['./workflow-analytics.component.scss'],
})
export class WorkflowAnalyticsComponent implements OnInit {
  from = ymd(new Date(Date.now() - 29 * 86400000));
  to = ymd(new Date());
  targetEntity = '';
  data: Analytics | null = null;
  loading = false;
  readonly typeCols = ['type', 'requests', 'approved', 'rejected', 'pending', 'avg', 'median', 'onTime', 'overdue', 'escalations'];
  readonly approverCols = ['name', 'decided', 'avg', 'onTime', 'pending', 'overdue'];
  readonly overdueCols = ['type', 'requester', 'assigned', 'since', 'late', 'escalated'];

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.load();
  }

  preset(days: number): void {
    this.to = ymd(new Date());
    this.from = ymd(new Date(Date.now() - (days - 1) * 86400000));
    this.load();
  }

  load(): void {
    const params = [
      { key: 'from', value: this.from },
      { key: 'to', value: this.to },
      { key: 'targetEntity', value: this.targetEntity },
    ];
    this.loading = true;
    this.http.GET(WorkflowAnalyticsController.summary, params).subscribe((res) => {
      this.loading = false;
      if (res.isSuccess) {
        // keep the type list when filtering by one type
        const types = this.targetEntity && this.data ? this.data.byType : null;
        this.data = res.data;
        if (types && this.data) this.allTypes = types;
        else if (this.data) this.allTypes = this.data.byType;
      } else this.alert.fromResponse(res);
    });
  }

  allTypes: TypeStats[] = [];

  /** 0.5 -> "30m", 26 -> "1d 2h" */
  dur(hours?: number | null): string {
    if (hours == null) return '—';
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    if (hours < 24) return `${Math.round(hours * 10) / 10}h`;
    const d = Math.floor(hours / 24);
    const h = Math.round(hours - d * 24);
    return h ? `${d}d ${h}h` : `${d}d`;
  }

  pct(v?: number | null): string {
    return v == null ? '—' : `${Math.round(v)}%`;
  }

  /** share of a total, for the small bars */
  share(v: number, total: number): number {
    return total ? Math.round((100 * v) / total) : 0;
  }

  onTimeClass(v?: number | null): string {
    if (v == null) return '';
    return v >= 90 ? 'good' : v >= 70 ? 'mid' : 'bad';
  }

  utc(v: string): string {
    return v && !/[zZ]|[+-]\d\d:\d\d$/.test(v) ? v + 'Z' : v;
  }
}
