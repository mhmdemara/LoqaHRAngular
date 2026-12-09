import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ProvisioningController } from 'src/base/APIs/EmployeeRecordsController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { PARTIES, PROVISION_KINDS, Person, ProvisionItem, ProvisionRequest, list, todayYmd, withDetails } from './records.utils';

const DEFAULT_PARTY: Record<string, string> = {
  Laptop: 'It', Phone: 'It', EmailAccount: 'It', SystemAccess: 'It', AccessCard: 'Security', Desk: 'Administration', Vehicle: 'Administration', Other: 'Administration',
};

/** New provisioning request: the employee, the date, and the items (each handled by a team). */
@Component({
  selector: 'app-provisioning-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'records.prov.new' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <app-employee-picker (picked)="person = $event"></app-employee-picker>
      <div class="grid-2 m-t-12">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'records.prov.neededBy' | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="neededBy" [min]="today" required />
        </mat-form-field>
      </div>
      <div class="section-label">{{ 'records.prov.items' | translate }}</div>
      <div class="kind-picks">
        <button type="button" class="chip" *ngFor="let k of kinds" (click)="add(k)"><mat-icon>add</mat-icon>{{ ('records.prov.kind.' + k) | translate }}</button>
      </div>
      <div class="prov-item" *ngFor="let it of items; let i = index">
        <strong class="pk">{{ ('records.prov.kind.' + it.kind) | translate }}</strong>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="pd">
          <mat-label>{{ 'records.prov.details' | translate }}</mat-label>
          <input matInput [(ngModel)]="it.details" maxlength="300" [required]="it.kind === 'Other'" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="pp">
          <mat-label>{{ 'records.prov.party' | translate }}</mat-label>
          <mat-select [(ngModel)]="it.party">
            <mat-option *ngFor="let p of parties" [value]="p">{{ 'recruitment.enums.party.' + p | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <button mat-icon-button type="button" (click)="items.splice(i, 1)"><mat-icon>close</mat-icon></button>
      </div>
      <div class="muted-text small" *ngIf="!items.length">{{ 'records.prov.pickItems' | translate }}</div>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ 'records.notes' | translate }}</mat-label>
        <input matInput [(ngModel)]="notes" maxlength="500" />
      </mat-form-field>
      <div class="ess-note m-t-12">{{ 'records.prov.note' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'records.probation.send' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ProvisioningDialogComponent {
  person: Person | null = null;
  today = todayYmd();
  neededBy = todayYmd();
  notes = '';
  items: { kind: string; details: string; party: string }[] = [];
  kinds = PROVISION_KINDS;
  parties = PARTIES;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ProvisioningDialogComponent>) {}

  add(kind: string): void {
    this.items.push({ kind, details: '', party: DEFAULT_PARTY[kind] ?? 'Administration' });
  }

  save(): void {
    if (!this.person) { this.alert.error('records.pickEmployee'); return; }
    if (!this.items.length) { this.alert.error('records.prov.pickItems'); return; }
    if (this.items.some((i) => i.kind === 'Other' && !i.details.trim())) { this.alert.error('records.prov.describeOther'); return; }
    const body = {
      userId: this.person.id,
      neededBy: this.neededBy,
      notes: this.notes.trim() || null,
      items: this.items.map((i) => ({ kind: i.kind, details: i.details.trim() || null, party: i.party })),
    };
    this.saving = true;
    this.http.POST(ProvisioningController.create, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r), 'records.probation.sent')) this.ref.close(true);
    });
  }
}

/** Mark an item done / not possible (with the asset or account given). */
@Component({
  selector: 'app-provisioning-item-dialog',
  template: `
    <h2 mat-dialog-title>{{ ('records.prov.kind.' + item.kind) | translate }} · {{ item.workerName }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="muted-text m-b-12" *ngIf="item.details">{{ item.details }}</div>
      <mat-radio-group [(ngModel)]="status" class="reco m-b-12">
        <mat-radio-button value="Done" color="primary">{{ 'records.prov.status.Done' | translate }}</mat-radio-button>
        <mat-radio-button value="NotPossible" color="warn">{{ 'records.prov.status.NotPossible' | translate }}</mat-radio-button>
        <mat-radio-button value="Open">{{ 'records.prov.status.Open' | translate }}</mat-radio-button>
      </mat-radio-group>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'records.prov.reference' | translate }}</mat-label>
        <input matInput [(ngModel)]="reference" maxlength="100" />
        <mat-hint>{{ 'records.prov.referenceHint' | translate }}</mat-hint>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100 m-t-12" subscriptSizing="dynamic">
        <mat-label>{{ (status === 'NotPossible' ? 'records.prov.whyNot' : 'records.notes') | translate }}</mat-label>
        <input matInput [(ngModel)]="notes" maxlength="300" />
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="saving">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ProvisioningItemDialogComponent {
  status = this.item.status === 'Open' ? 'Done' : this.item.status;
  reference = this.item.reference ?? '';
  notes = this.item.notes ?? '';
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ProvisioningItemDialogComponent>, @Inject(MAT_DIALOG_DATA) public item: ProvisionItem) {}

  save(): void {
    if (this.status === 'NotPossible' && !this.notes.trim()) { this.alert.error('records.prov.whyNotRequired'); return; }
    this.saving = true;
    this.http.POST(ProvisioningController.updateItem, { id: this.item.id, status: this.status, reference: this.reference.trim() || null, notes: this.notes.trim() || null }).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(r)) this.ref.close(true);
    });
  }
}

/** /employee-records/provisioning — requests (manager / HR) and the items my team handles. */
@Component({
  selector: 'app-provisioning',
  templateUrl: './provisioning.component.html',
  styleUrls: ['./records.scss'],
})
export class ProvisioningComponent implements OnInit {
  requests: ProvisionRequest[] = [];
  items: ProvisionItem[] = [];
  openOnly = true;
  tab = 0;
  loading = false;
  readonly isHr: boolean;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(ProvisioningController.requests).subscribe((r) => {
      this.loading = false;
      this.requests = list<ProvisionRequest>(r);
    });
    this.loadItems();
  }

  loadItems(): void {
    this.http.GET(ProvisioningController.myItems, [{ key: 'openOnly', value: this.openOnly }]).subscribe((r) => (this.items = list<ProvisionItem>(r)));
  }

  create(): void {
    this.dialog.open(ProvisioningDialogComponent, { width: '760px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  handle(i: ProvisionItem): void {
    this.dialog.open(ProvisioningItemDialogComponent, { data: i, width: '560px', maxWidth: '95vw' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async cancel(r: ProvisionRequest): Promise<void> {
    if (!(await this.alert.confirm('records.prov.confirmCancel', { name: r.workerName }))) return;
    this.http.POST(ProvisioningController.cancel, r.id).subscribe((x) => this.alert.fromResponse(x) && this.load());
  }

  icon(kind: string): string {
    return ({ Laptop: 'laptop', Phone: 'smartphone', EmailAccount: 'mail', SystemAccess: 'key', AccessCard: 'badge', Desk: 'chair', Vehicle: 'directions_car' } as any)[kind] ?? 'inventory_2';
  }
}
