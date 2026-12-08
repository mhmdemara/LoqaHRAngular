import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { WorkflowDelegationController } from 'src/base/APIs/WorkflowDelegationController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { WorkflowDelegation, targetEntityKey } from '../workflow-ext.models';
import { DelegationDialogComponent } from './delegation-dialog.component';

/**
 * Approval delegation.
 *  - route data { admin: false }: my delegations (given / received) - any employee.
 *  - route data { admin: true } : HR / admin - every delegation, can delegate for any employee.
 */
@Component({
  selector: 'app-delegations',
  templateUrl: './delegations.component.html',
})
export class DelegationsComponent extends BaseService implements OnInit {
  admin = false;
  tab = 0;
  given: WorkflowDelegation[] = [];
  received: WorkflowDelegation[] = [];
  all: WorkflowDelegation[] = [];
  total = 0;
  stateFilter = 'Active';
  pageIndex = 0;
  pageSize = 25;
  loading = false;
  targetEntityKey = targetEntityKey;

  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private alert: AlertService,
    private dialog: MatDialog
  ) {
    super(injector);
  }

  ngOnInit(): void {
    this.admin = !!this.activatedRoute.snapshot.data['admin'];
    this.load();
  }

  get list(): WorkflowDelegation[] {
    return this.admin ? this.all : this.tab === 0 ? this.given : this.received;
  }

  get columns(): string[] {
    if (this.admin) return ['delegator', 'delegate', 'period', 'requests', 'state', 'count', 'actions'];
    return this.tab === 0
      ? ['delegate', 'period', 'requests', 'state', 'count', 'actions']
      : ['delegator', 'period', 'requests', 'state', 'count', 'actions'];
  }

  get activeReceived(): number {
    return this.received.filter((r) => r.state === 'Active').length;
  }

  load(): void {
    this.loading = true;
    if (this.admin) {
      this.httpService
        .GET(WorkflowDelegationController.getAll, [
          { key: 'State', value: this.stateFilter },
          { key: 'PageIndex', value: this.pageIndex + 1 },
          { key: 'PageSize', value: this.pageSize },
        ])
        .subscribe((res) => {
          this.loading = false;
          if (!this.alert.fromResponse(res)) return;
          this.all = res.data ?? [];
          this.total = res.dataPages?.total ?? this.all.length;
        });
    } else {
      this.httpService.GET(WorkflowDelegationController.getMyDelegations).subscribe((res) => {
        this.loading = false;
        if (!this.alert.fromResponse(res)) return;
        this.given = res.data?.given ?? [];
        this.received = res.data?.received ?? [];
      });
    }
  }

  onPage(e: PageEvent): void {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.load();
  }

  create(): void {
    this.dialog
      .open(DelegationDialogComponent, { width: '680px', maxWidth: '95vw', data: { admin: this.admin } })
      .afterClosed()
      .subscribe((model) => {
        if (!model) return;
        this.httpService.POST(WorkflowDelegationController.create, model).subscribe((res) => {
          if (!this.alert.fromResponse(res, 'workflow.delegation.created')) return;
          this.tab = 0;
          this.load();
        });
      });
  }

  canRevoke(d: WorkflowDelegation): boolean {
    return d.isActive && d.state !== 'Expired';
  }

  async revoke(d: WorkflowDelegation) {
    if (!(await this.alert.confirm('workflow.delegation.confirmRevoke', { from: d.delegatorName, to: d.delegateName }, 'workflow.delegation.revoke', true))) return;
    this.httpService.POST(WorkflowDelegationController.revoke(d.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'workflow.delegation.revoked')) this.load();
    });
  }
}
