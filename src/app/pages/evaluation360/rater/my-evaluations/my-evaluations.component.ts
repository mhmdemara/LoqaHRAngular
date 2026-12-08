import { Component, Injector, OnInit } from '@angular/core';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { MyEvaluation, raterKey } from '../../evaluation360.models';

/** Employee: evaluations I have to fill (self, manager, peers, direct reports). */
@Component({
  selector: 'app-e360-my-evaluations',
  templateUrl: './my-evaluations.component.html',
})
export class MyEvaluationsComponent extends BaseService implements OnInit {
  items: MyEvaluation[] = [];
  groups: { cycle: string; endDate: string; items: MyEvaluation[] }[] = [];
  loading = true;
  raterKey = raterKey;
  columns = ['employee', 'relationship', 'status', 'actions'];

  constructor(public override injector: Injector, private httpService: HttpService, private alert: AlertService) {
    super(injector);
  }

  get pendingCount(): number {
    return this.items.filter((i) => i.status !== 'Submitted').length;
  }

  ngOnInit(): void {
    this.httpService.GET(Evaluation360Controller.getMyEvaluations).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.items = res.data ?? [];
      const map = new Map<number, { cycle: string; endDate: string; items: MyEvaluation[] }>();
      this.items.forEach((i) => {
        if (!map.has(i.cycleId)) map.set(i.cycleId, { cycle: i.cycleName, endDate: i.endDate, items: [] });
        map.get(i.cycleId)!.items.push(i);
      });
      this.groups = [...map.values()];
    });
  }

  open(e: MyEvaluation): void {
    this.router.navigate(['/evaluation/evaluate', e.assignmentId]);
  }
}
