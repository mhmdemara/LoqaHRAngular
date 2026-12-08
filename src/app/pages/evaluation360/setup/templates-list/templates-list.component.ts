import { Component, Injector, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { EvalJobName, EvalTemplateListItem, raterKey } from '../../evaluation360.models';

/** HR: evaluation templates per job + which jobs are not covered yet. */
@Component({
  selector: 'app-e360-templates-list',
  templateUrl: './templates-list.component.html',
})
export class TemplatesListComponent extends BaseService implements OnInit {
  templates: EvalTemplateListItem[] = [];
  jobs: EvalJobName[] = [];
  loading = false;
  raterKey = raterKey;
  columns = ['name', 'jobs', 'raters', 'questions', 'weight', 'actions'];
  jobColumns = ['job', 'employees', 'template'];

  constructor(public override injector: Injector, private httpService: HttpService, private alert: AlertService) {
    super(injector);
  }

  get uncovered(): number {
    return this.jobs.filter((j) => !j.templateId).length;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    forkJoin([
      this.httpService.GET(Evaluation360Controller.getTemplates),
      this.httpService.GET(Evaluation360Controller.getJobNames),
    ]).subscribe(([t, j]) => {
      this.loading = false;
      if (this.alert.fromResponse(t)) this.templates = t.data ?? [];
      if (j.isSuccess) this.jobs = j.data ?? [];
    });
  }

  open(id: number | 'new'): void {
    this.router.navigate(['/evaluation/admin/templates', id]);
  }

  async remove(t: EvalTemplateListItem) {
    if (!(await this.alert.confirm('evaluation.templates.confirmDelete', { name: t.name }, 'actions.delete', true))) return;
    this.httpService.POST(Evaluation360Controller.deleteTemplate(t.id)).subscribe((res) => {
      if (this.alert.fromResponse(res)) {
        this.alert.success(res.message);
        this.load();
      }
    });
  }
}
