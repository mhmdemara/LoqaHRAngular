import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { EvalCycle } from '../../evaluation360.models';
import { CycleDialogComponent } from './cycle-dialog.component';

/** HR: evaluation cycles. */
@Component({
  selector: 'app-e360-cycles-list',
  templateUrl: './cycles-list.component.html',
})
export class CyclesListComponent extends BaseService implements OnInit {
  cycles: EvalCycle[] = [];
  loading = false;
  columns = ['name', 'period', 'status', 'participants', 'completion', 'actions'];

  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private alert: AlertService,
    private dialog: MatDialog
  ) {
    super(injector);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.httpService.GET(Evaluation360Controller.getCycles).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.cycles = res.data ?? [];
    });
  }

  canEdit(c: EvalCycle): boolean {
    return c.status === 'Draft' || c.status === 'Active';
  }

  edit(c?: EvalCycle): void {
    this.dialog
      .open(CycleDialogComponent, { width: '720px', maxWidth: '95vw', data: c ?? null })
      .afterClosed()
      .subscribe((model) => {
        if (!model) return;
        this.httpService.POST(Evaluation360Controller.saveCycle, model).subscribe((res) => {
          if (!this.alert.fromResponse(res, 'shared.savedSuccessfully')) return;
          if (!c) this.open(res.data);
          else this.load();
        });
      });
  }

  open(id: number): void {
    this.router.navigate(['/evaluation/admin/cycles', id]);
  }
}
