import { Component, OnInit } from '@angular/core';
import { OrganizationController } from 'src/base/APIs/OrganizationController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';

interface Person {
  id: number;
  name: string;
  jobName?: string;
  departmentCode?: string;
  departmentName?: string;
  managerId?: number | null;
}

interface OrgNode extends Person {
  children: OrgNode[];
  /** everyone under this person (all levels) */
  teamSize: number;
}

/**
 * /organization/chart — reporting lines built from each employee's manager (AppUser.ParentId).
 * The first two levels open by default; search opens the path to every match.
 */
@Component({
  selector: 'app-org-chart',
  templateUrl: './org-chart.component.html',
  styleUrls: ['./org-chart.component.scss'],
})
export class OrgChartComponent implements OnInit {
  roots: OrgNode[] = [];
  people = 0;
  loading = false;
  search = '';
  department = '';
  departments: { code: string; name: string }[] = [];
  open = new Set<number>();
  matches = new Set<number>();

  private byId = new Map<number, OrgNode>();

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.loading = true;
    this.http.GET(OrganizationController.chart).subscribe((res) => {
      this.loading = false;
      if (!this.alert.fromResponse(res)) return;
      this.build(res.data ?? []);
    });
  }

  private build(list: Person[]) {
    this.people = list.length;
    this.byId = new Map(list.map((p) => [p.id, { ...p, children: [], teamSize: 0 }]));
    const roots: OrgNode[] = [];
    for (const node of this.byId.values()) {
      const parent = node.managerId != null ? this.byId.get(node.managerId) : undefined;
      if (parent && !this.isAncestor(node, parent)) parent.children.push(node);
      else roots.push(node);
    }
    const sortTree = (nodes: OrgNode[]) => {
      nodes.sort((a, b) => b.children.length - a.children.length || a.name.localeCompare(b.name));
      nodes.forEach((n) => sortTree(n.children));
    };
    sortTree(roots);
    const size = (n: OrgNode): number => (n.teamSize = n.children.reduce((s, c) => s + 1 + size(c), 0));
    roots.forEach(size);
    // managers first, then the people with nobody above and nobody under them
    this.roots = roots;
    roots.forEach((r) => {
      this.open.add(r.id);
      r.children.forEach((c) => this.open.add(c.id));
    });

    const seen = new Map<string, string>();
    list.forEach((p) => p.departmentCode && seen.set(p.departmentCode, p.departmentName || p.departmentCode));
    this.departments = [...seen.entries()].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** guards against manager loops (A -> B -> A) in the data */
  private isAncestor(node: OrgNode, candidateParent: OrgNode): boolean {
    let cur: OrgNode | undefined = candidateParent;
    for (let guard = 0; cur && guard < 1000; guard++) {
      if (cur.managerId === node.id) return true;
      cur = cur.managerId != null ? this.byId.get(cur.managerId) : undefined;
    }
    return false;
  }

  get managersOnly(): OrgNode[] {
    return this.roots.filter((r) => r.children.length);
  }

  get loners(): OrgNode[] {
    return this.roots.filter((r) => !r.children.length);
  }

  toggle(n: OrgNode) {
    this.open.has(n.id) ? this.open.delete(n.id) : this.open.add(n.id);
  }

  expandAll(value: boolean) {
    this.open.clear();
    if (value) this.byId.forEach((n) => n.children.length && this.open.add(n.id));
    else this.roots.forEach((r) => this.open.add(r.id));
  }

  applyFilter() {
    this.matches.clear();
    const q = this.search.trim().toLowerCase();
    if (!q && !this.department) return;
    this.byId.forEach((n) => {
      const text = `${n.name} ${n.jobName ?? ''} ${n.departmentName ?? ''}`.toLowerCase();
      if ((!q || text.includes(q)) && (!this.department || n.departmentCode === this.department)) {
        this.matches.add(n.id);
        // open the path from the top to this person
        let cur = n.managerId != null ? this.byId.get(n.managerId) : undefined;
        for (let guard = 0; cur && guard < 1000; guard++) {
          this.open.add(cur.id);
          cur = cur.managerId != null ? this.byId.get(cur.managerId) : undefined;
        }
      }
    });
  }

  initials(name: string) {
    return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
  }

  trackId = (_: number, n: OrgNode) => n.id;
}
