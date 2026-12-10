import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { EmployeeRecordsController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { ContractDialogComponent, ContractDialogData } from './contract-dialog.component';
import { ContractImportDialogComponent } from './contract-import-dialog.component';
import { Contract, ContractStatus, downloadRecordFile, list } from './records.utils';

/** /employee-records/contracts (HR) — employment contracts, renewals and endings. */
@Component({
  selector: 'app-employee-contracts',
  templateUrl: './contracts.component.html',
  styleUrls: ['./records.scss'],
})
export class ContractsComponent implements OnInit {
  rows: Contract[] = [];
  status: ContractStatus | '' = 'Active';
  endingSoon = false;
  search = '';
  loading = false;
  readonly statuses: ContractStatus[] = ['Active', 'Renewed', 'Ended'];
  readonly cols = ['worker', 'number', 'kind', 'period', 'salary', 'status', 'file', 'actions'];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.load();
  }

  get counts() {
    return {
      active: this.rows.filter((r) => r.status === 'Active' && !r.isExpired).length,
      ending: this.rows.filter((r) => r.status === 'Active' && r.daysLeft != null && r.daysLeft >= 0 && r.daysLeft <= 60).length,
      expired: this.rows.filter((r) => r.isExpired).length,
    };
  }

  load(): void {
    const params: any[] = [];
    if (this.status) params.push({ key: 'status', value: this.status });
    if (this.endingSoon) params.push({ key: 'endingWithinDays', value: 60 });
    if (this.search.trim()) params.push({ key: 'search', value: this.search.trim() });
    this.loading = true;
    this.http.GET(EmployeeRecordsController.contracts, params).subscribe((r) => {
      this.loading = false;
      this.rows = list<Contract>(r);
    });
  }

  open(mode: ContractDialogData['mode'], contract: Contract | null = null): void {
    this.dialog.open(ContractDialogComponent, { data: { mode, contract }, width: mode === 'end' ? '520px' : '760px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  importExcel(): void {
    this.dialog.open(ContractImportDialogComponent, { width: '820px', maxWidth: '95vw', disableClose: true })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  download(c: Contract): void {
    if (c.fileId) downloadRecordFile(this.http, this.alert, c.fileId, c.fileName || 'contract');
  }

  async remove(c: Contract): Promise<void> {
    if (!(await this.alert.confirm('records.contracts.confirmDelete', { name: c.contractNumber }, 'actions.delete', true))) return;
    this.http.POST(EmployeeRecordsController.deleteContract, c.id).subscribe((r) => this.alert.fromResponse(r, 'shared.deletedSuccessfully') && this.load());
  }

  /** "BASIC 5,000 · HOUSING 1,250 …" */
  salaryTooltip(c: Contract): string {
    return (c.salaryLines ?? []).map((l) => `${l.name}: ${l.amount.toLocaleString('en-US')}`).join(' · ');
  }
}
