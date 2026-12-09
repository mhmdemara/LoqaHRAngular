import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { EmployeeDocumentTypeController, EmployeeRecordsController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { DocumentDialogComponent } from './document-dialog.component';
import { DocType, DocumentState, EmpDocument, downloadRecordFile, list } from './records.utils';

interface Missing { userId: number; workerCode?: string; workerName?: string; departmentCode?: string; missing: string[]; }

/** /employee-records/documents (HR) — employee documents with expiry state, and who misses a mandatory one. */
@Component({
  selector: 'app-employee-documents',
  templateUrl: './documents.component.html',
  styleUrls: ['./records.scss'],
})
export class DocumentsComponent implements OnInit {
  rows: EmpDocument[] = [];
  missing: Missing[] = [];
  types: DocType[] = [];
  summary = { total: 0, expired: 0, expiringSoon: 0, employeesMissingMandatory: 0 };
  typeId: number | null = null;
  state: DocumentState | '' = '';
  search = '';
  tab = 0;
  loading = false;
  readonly states: DocumentState[] = ['Expired', 'ExpiringSoon', 'Valid', 'NoExpiry'];
  readonly cols = ['worker', 'type', 'number', 'issue', 'expiry', 'state', 'file', 'actions'];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.http.GET(EmployeeDocumentTypeController.getall).subscribe((r) => (this.types = list<DocType>(r)));
    this.load();
  }

  load(): void {
    const params: any[] = [];
    if (this.typeId) params.push({ key: 'typeId', value: this.typeId });
    if (this.state) params.push({ key: 'state', value: this.state });
    if (this.search.trim()) params.push({ key: 'search', value: this.search.trim() });
    this.loading = true;
    this.http.GET(EmployeeRecordsController.documents, params).subscribe((r) => {
      this.loading = false;
      this.rows = list<EmpDocument>(r);
    });
    this.http.GET(EmployeeRecordsController.documentsSummary).subscribe((r) => r.isSuccess && (this.summary = r.data));
    this.http.GET(EmployeeRecordsController.missingDocuments).subscribe((r) => (this.missing = list<Missing>(r)));
  }

  filterState(s: DocumentState): void {
    this.state = this.state === s ? '' : s;
    this.tab = 0;
    this.load();
  }

  edit(doc?: EmpDocument): void {
    if (!this.types.some((t) => t.isActive) && !doc) {
      this.alert.error('records.docs.noTypes');
      return;
    }
    this.dialog.open(DocumentDialogComponent, { data: { doc: doc ?? null, types: this.types }, width: '680px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  download(d: EmpDocument): void {
    if (d.fileId) downloadRecordFile(this.http, this.alert, d.fileId, d.fileName || 'document');
  }

  async remove(d: EmpDocument): Promise<void> {
    if (!(await this.alert.confirm('records.docs.confirmDelete', { name: `${d.documentTypeName} - ${d.workerName}` }, 'actions.delete', true))) return;
    this.http.POST(EmployeeRecordsController.deleteDocument, d.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.load());
  }
}
