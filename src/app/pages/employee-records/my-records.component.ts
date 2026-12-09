import { Component, OnInit } from '@angular/core';
import { EmployeeRecordsController, ProbationController } from 'src/base/APIs/EmployeeRecordsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { Contract, EmpDocument, Probation, downloadRecordFile, list } from './records.utils';

/** /employee-records/mine — my documents, contracts and probation (read only). */
@Component({
  selector: 'app-my-records',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <h4 class="section"><mat-icon>badge</mat-icon>{{ 'records.my.documents' | translate }}</h4>
        <div class="doc-cards" *ngIf="docs.length; else noDocs">
          <div class="doc-card" *ngFor="let d of docs" [ngClass]="'c-' + d.state">
            <div class="doc-top">
              <strong>{{ d.documentTypeName }}</strong>
              <span class="st" [ngClass]="'s-' + d.state">{{ ('records.state.' + d.state) | translate }}</span>
            </div>
            <div class="muted-text" dir="ltr" *ngIf="d.number">{{ d.number }}</div>
            <div class="small" *ngIf="d.expiryDate">{{ 'records.docs.expiryDate' | translate }}: <span dir="ltr">{{ d.expiryDate | date: 'dd/MM/yyyy' }}</span></div>
            <button mat-button type="button" *ngIf="d.fileId" (click)="download(d.fileId, d.fileName)"><mat-icon>download</mat-icon>{{ 'records.download' | translate }}</button>
          </div>
        </div>
        <ng-template #noDocs><div class="empty small">{{ 'records.my.noDocuments' | translate }}</div></ng-template>
        <div class="muted-text small m-t-8">{{ 'records.my.docsNote' | translate }}</div>

        <h4 class="section"><mat-icon>description</mat-icon>{{ 'records.my.contracts' | translate }}</h4>
        <div class="table-responsive" *ngIf="contracts.length; else noContracts">
          <table mat-table [dataSource]="contracts" class="w-100">
            <ng-container matColumnDef="number">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.contracts.number' | translate }}</th>
              <td mat-cell *matCellDef="let c" dir="ltr" class="num">{{ c.contractNumber }}</td>
            </ng-container>
            <ng-container matColumnDef="kind">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.contracts.kind' | translate }}</th>
              <td mat-cell *matCellDef="let c">{{ ('records.kind.' + c.kind) | translate }}</td>
            </ng-container>
            <ng-container matColumnDef="period">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.contracts.period' | translate }}</th>
              <td mat-cell *matCellDef="let c" dir="ltr" class="num">{{ c.startDate | date: 'dd/MM/yyyy' }} → {{ c.endDate ? (c.endDate | date: 'dd/MM/yyyy') : '∞' }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.status' | translate }}</th>
              <td mat-cell *matCellDef="let c"><span class="st" [ngClass]="c.isExpired ? 's-Expired' : 's-c' + c.status">{{ (c.isExpired ? 'records.contracts.expired' : 'records.cstatus.' + c.status) | translate }}</span></td>
            </ng-container>
            <ng-container matColumnDef="file">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let c"><button mat-icon-button type="button" *ngIf="c.fileId" (click)="download(c.fileId, c.fileName)"><mat-icon>download</mat-icon></button></td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="['number', 'kind', 'period', 'status', 'file']"></tr>
            <tr mat-row *matRowDef="let r; columns: ['number', 'kind', 'period', 'status', 'file']"></tr>
          </table>
        </div>
        <ng-template #noContracts><div class="empty small">{{ 'records.my.noContracts' | translate }}</div></ng-template>

        <ng-container *ngIf="probations.length">
          <h4 class="section"><mat-icon>hourglass_top</mat-icon>{{ 'records.my.probation' | translate }}</h4>
          <div class="facts" *ngFor="let p of probations">
            <div><span class="muted-text">{{ 'records.probation.period' | translate }}</span><strong dir="ltr">{{ p.startDate | date: 'dd/MM/yyyy' }} → {{ p.endDate | date: 'dd/MM/yyyy' }}</strong></div>
            <div><span class="muted-text">{{ 'records.status' | translate }}</span><span class="st" [ngClass]="'s-p' + p.status">{{ ('records.pstatus.' + p.status) | translate }}</span></div>
          </div>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./records.scss'],
})
export class MyRecordsComponent implements OnInit {
  docs: EmpDocument[] = [];
  contracts: Contract[] = [];
  probations: Probation[] = [];

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.http.GET(EmployeeRecordsController.myDocuments).subscribe((r) => (this.docs = list<EmpDocument>(r)));
    this.http.GET(EmployeeRecordsController.myContracts).subscribe((r) => (this.contracts = list<Contract>(r)));
    this.http.GET(ProbationController.mine).subscribe((r) => (this.probations = list<Probation>(r)));
  }

  download(fileId: number, name?: string): void {
    downloadRecordFile(this.http, this.alert, fileId, name || 'file');
  }
}
