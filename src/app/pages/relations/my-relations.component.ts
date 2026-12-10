import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { EmployeeRelationsController as Api } from 'src/base/APIs/EmployeeRelationsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PerfPerson, withDetails } from '../performance/performance.models';
import { PerfNoteDialogComponent } from '../performance/perf-shared.component';
import { LetterDialogComponent, SignDialogComponent, downloadErFile } from './er-shared.component';
import { COMPLAINT_CATEGORIES, ErCase, ErComplaint, ErLetter, ErPenalty, ErPolicy, MyRelations } from './relations.models';

/** /relations/mine — my letters (sign), penalties (appeal), summons (answer), complaints and policies (acknowledge). */
@Component({
  selector: 'app-my-relations',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <ng-container *ngIf="d">
          <div class="callout warn" *ngIf="todo() > 0">{{ 'er.my.todo' | translate: { n: todo() } }}</div>
          <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms" [(selectedIndex)]="tab">
            <mat-tab>
              <ng-template mat-tab-label>{{ 'er.my.letters' | translate }}<span class="badge-n" *ngIf="toSign()">{{ toSign() }}</span></ng-template>
              <table class="lines m-t-12" *ngIf="d.letters.length; else noLetters">
                <tbody>
                  <tr *ngFor="let l of d.letters">
                    <td><a href="javascript:void(0)" (click)="openLetter(l)"><b>{{ l.subject }}</b></a>
                      <small class="muted-text d-block">{{ l.letterNumber }} · {{ ('er.letterType.' + l.type) | translate }}</small></td>
                    <td class="nowrap">{{ l.issuedAt | date: 'yyyy-MM-dd' }}</td>
                    <td><span class="pst" [ngClass]="l.signedAt ? 'ok' : l.requiresSignature && !l.refusedAt ? 'warn' : ''">{{ letterState(l) | translate }}</span></td>
                    <td class="act"><button mat-flat-button color="primary" *ngIf="l.requiresSignature && !l.signedAt && !l.refusedAt" (click)="openLetter(l)">
                      <mat-icon>draw</mat-icon>{{ 'er.sign.signLetter' | translate }}</button></td>
                  </tr>
                </tbody>
              </table>
              <ng-template #noLetters><div class="empty">{{ 'er.noLetters' | translate }}</div></ng-template>
            </mat-tab>
            <mat-tab>
              <ng-template mat-tab-label>{{ 'er.my.investigations' | translate }}<span class="badge-n" *ngIf="openSummons()">{{ openSummons() }}</span></ng-template>
              <div class="note m-t-12"><mat-icon>info</mat-icon>{{ 'er.my.summonsHint' | translate }}</div>
              <div class="cards" *ngIf="d.summons.length; else noSummons">
                <div class="card" *ngFor="let c of d.summons">
                  <div class="c-top"><span class="c-title">{{ c.caseNumber }}</span><app-er-status [s]="c.status"></app-er-status></div>
                  <div class="c-meta">{{ c.violationName || ('er.unclassified' | translate) }} · {{ c.incidentDate | date: 'yyyy-MM-dd' }}</div>
                  <div class="c-meta" *ngFor="let s of c.sessions">{{ 'er.session' | translate }}: <b>{{ s.sessionAt | date: 'yyyy-MM-dd HH:mm' }}</b> {{ s.location }}</div>
                  <div class="small pre" *ngIf="c.employeeStatement"><b>{{ 'er.myStatement' | translate }}:</b> {{ c.employeeStatement }}</div>
                  <div class="c-actions"><button mat-flat-button color="primary" (click)="statement(c)">{{ (c.employeeStatement ? 'er.editStatement' : 'er.writeStatement') | translate }}</button></div>
                </div>
              </div>
              <ng-template #noSummons><div class="empty">{{ 'er.my.noSummons' | translate }}</div></ng-template>
            </mat-tab>
            <mat-tab>
              <ng-template mat-tab-label>{{ 'er.my.penalties' | translate }}</ng-template>
              <div class="note m-t-12"><mat-icon>info</mat-icon>{{ 'er.my.appealHint' | translate: { n: d.appealDays } }}</div>
              <div class="cards" *ngIf="d.penalties.length; else noPenalties">
                <div class="card" *ngFor="let p of d.penalties" [style.opacity]="p.isExpired || p.status === 'Cancelled' ? 0.6 : 1">
                  <div class="c-top"><span class="c-title"><app-er-penalty [type]="p.penaltyType" [value]="p.value"></app-er-penalty></span>
                    <app-er-status [s]="p.status" prefix="er.penaltyStatus"></app-er-status></div>
                  <div class="c-meta">{{ p.penaltyNumber }} · {{ p.violationName }}</div>
                  <div class="c-meta">{{ 'er.effective' | translate }} {{ p.effectiveDate | date: 'yyyy-MM-dd' }} ·
                    {{ (p.isExpired ? 'er.expiredOn' : 'er.activeUntil') | translate }} {{ p.expiresOn | date: 'yyyy-MM-dd' }}</div>
                  <div class="c-meta" *ngIf="p.deductionAmount">{{ 'er.deduction' | translate }}: <b dir="ltr">{{ p.deductionAmount | number: '1.2-2' }}</b></div>
                  <div class="c-meta" *ngIf="p.appeal">{{ 'er.appealLabel' | translate }}: <app-er-status [s]="p.appeal.status" prefix="er.appealStatus"></app-er-status>
                    <span *ngIf="p.appeal.decisionNote"> — {{ p.appeal.decisionNote }}</span></div>
                  <div class="c-actions">
                    <button mat-stroked-button *ngIf="p.canAppeal" (click)="appeal(p)">{{ 'er.appealBtn' | translate }}</button>
                    <small class="muted-text" *ngIf="p.canAppeal">{{ 'er.appealUntil' | translate: { d: (p.appealDeadline | date: 'yyyy-MM-dd') } }}</small>
                    <button mat-button *ngIf="p.appeal?.status === 'Submitted'" (click)="withdrawAppeal(p)">{{ 'er.withdrawAppeal' | translate }}</button>
                  </div>
                </div>
              </div>
              <ng-template #noPenalties><div class="empty">{{ 'er.my.noPenalties' | translate }}</div></ng-template>
            </mat-tab>
            <mat-tab>
              <ng-template mat-tab-label>{{ 'er.my.policies' | translate }}<span class="badge-n" *ngIf="toAck()">{{ toAck() }}</span></ng-template>
              <table class="lines m-t-12" *ngIf="d.policies.length; else noPolicies">
                <tbody>
                  <tr *ngFor="let p of d.policies">
                    <td><a href="javascript:void(0)" (click)="openPolicy(p)"><b>{{ p.title }}</b></a>
                      <small class="muted-text d-block">{{ p.category }} · {{ 'er.version' | translate: { n: p.version } }}</small></td>
                    <td class="nowrap">{{ p.publishedAt | date: 'yyyy-MM-dd' }}</td>
                    <td><span class="pst" [ngClass]="p.myAcknowledgedAt ? 'ok' : p.isOverdue ? 'bad' : p.requiresAcknowledgement ? 'warn' : ''">{{ policyState(p) | translate }}</span>
                      <small class="muted-text d-block" *ngIf="p.requiresAcknowledgement && !p.myAcknowledgedAt && p.dueDate">{{ 'er.before' | translate }} {{ p.dueDate | date: 'yyyy-MM-dd' }}</small></td>
                    <td class="act"><button mat-flat-button color="primary" *ngIf="p.requiresAcknowledgement && !p.myAcknowledgedAt" (click)="openPolicy(p)">{{ 'er.readAndAck' | translate }}</button></td>
                  </tr>
                </tbody>
              </table>
              <ng-template #noPolicies><div class="empty">{{ 'er.noPolicies' | translate }}</div></ng-template>
            </mat-tab>
            <mat-tab>
              <ng-template mat-tab-label>{{ 'er.my.complaints' | translate }}</ng-template>
              <div class="rec-toolbar">
                <span class="muted-text small">{{ 'er.my.complaintHint' | translate }}</span>
                <span class="spacer"></span>
                <button mat-flat-button color="primary" (click)="complain()"><mat-icon>add_comment</mat-icon>{{ 'er.newComplaint' | translate }}</button>
              </div>
              <div class="cards" *ngIf="d.complaints.length; else noComplaints">
                <div class="card" *ngFor="let c of d.complaints">
                  <div class="c-top"><span class="c-title">{{ c.subject }}</span><app-er-status [s]="c.status" prefix="er.complaintStatus"></app-er-status></div>
                  <div class="c-meta">{{ c.complaintNumber }} · {{ ('er.complaintCategory.' + c.category) | translate }} · {{ c.submittedAt | date: 'yyyy-MM-dd' }}
                    <ng-container *ngIf="c.isAnonymous"> · {{ 'er.anonymous' | translate }}</ng-container></div>
                  <div class="small pre">{{ c.details }}</div>
                  <div class="callout ok" *ngIf="c.response"><b>{{ 'er.response' | translate }}</b>{{ c.response }}</div>
                  <div class="c-actions"><button mat-button color="warn" *ngIf="c.status === 'Submitted' || c.status === 'InReview'" (click)="withdrawComplaint(c)">{{ 'er.withdraw' | translate }}</button></div>
                </div>
              </div>
              <ng-template #noComplaints><div class="empty">{{ 'er.noComplaints' | translate }}</div></ng-template>
            </mat-tab>
          </mat-tab-group>
        </ng-container>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./relations.scss'],
})
export class MyRelationsComponent implements OnInit {
  d: MyRelations | null = null;
  loading = false;
  tab = 0;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.load(true);
  }

  load(first = false): void {
    this.loading = true;
    this.http.GET(Api.mine).subscribe((res) => {
      this.loading = false;
      if (!res?.isSuccess) return;
      this.d = res.data;
      if (first) this.tab = this.toSign() ? 0 : this.openSummons() ? 1 : this.toAck() ? 3 : 0;
    });
  }

  toSign = () => this.d?.letters.filter((l) => l.requiresSignature && !l.signedAt && !l.refusedAt).length ?? 0;
  openSummons = () => this.d?.summons.filter((c) => !c.employeeStatement).length ?? 0;
  toAck = () => this.d?.policies.filter((p) => p.requiresAcknowledgement && !p.myAcknowledgedAt).length ?? 0;
  todo = () => this.toSign() + this.openSummons() + this.toAck();

  letterState(l: ErLetter): string {
    return l.signedAt ? 'er.letterState.signed' : l.refusedAt ? 'er.letterState.refused' : l.requiresSignature ? 'er.letterState.toSign' : 'er.letterState.issued';
  }
  policyState(p: ErPolicy): string {
    return p.myAcknowledgedAt ? 'er.policyState.done' : !p.requiresAcknowledgement ? 'er.policyState.info' : p.isOverdue ? 'er.policyState.overdue' : 'er.policyState.pending';
  }

  openLetter(l: ErLetter): void {
    if (!l.readAt) this.http.POST(Api.readLetter, l.id).subscribe();
    this.dialog.open(LetterDialogComponent, { width: '720px', data: { letter: l, mine: true } }).afterClosed().subscribe(() => this.load());
  }

  statement(c: ErCase): void {
    this.dialog
      .open(PerfNoteDialogComponent, { width: '640px', data: { title: 'er.writeStatement', label: 'er.myStatement', hint: 'er.statementHint', value: c.employeeStatement ?? '', required: true, confirm: 'er.send' } })
      .afterClosed()
      .subscribe((text) => {
        if (!text) return;
        this.http.POST(Api.statement, { caseId: c.id, statement: text }).subscribe((res) => this.alert.fromResponse(res, 'er.statementSent') && this.load());
      });
  }

  appeal(p: ErPenalty): void {
    this.dialog
      .open(PerfNoteDialogComponent, { width: '600px', data: { title: 'er.appealBtn', label: 'er.appealReason', hint: 'er.appealHint', required: true, confirm: 'er.send' } })
      .afterClosed()
      .subscribe((reason) => {
        if (!reason) return;
        this.http.POST(Api.appeal, { penaltyId: p.id, reason }).subscribe((res) => this.alert.fromResponse(res, 'er.appealSent') && this.load());
      });
  }

  async withdrawAppeal(p: ErPenalty): Promise<void> {
    if (!(await this.alert.confirm('er.confirmWithdrawAppeal', {}, 'er.withdrawAppeal', true))) return;
    this.http.POST(Api.withdrawAppeal, p.appeal!.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }

  openPolicy(p: ErPolicy): void {
    this.dialog.open(PolicyReadDialogComponent, { width: '760px', data: p }).afterClosed().subscribe((ok) => ok && this.load());
  }

  complain(): void {
    this.dialog.open(ComplaintDialogComponent, { width: '620px' }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async withdrawComplaint(c: ErComplaint): Promise<void> {
    if (!(await this.alert.confirm('er.confirmWithdrawComplaint', { n: c.complaintNumber }, 'er.withdraw', true))) return;
    this.http.POST(Api.withdrawComplaint, c.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }
}

/** A policy to read: acknowledge, or sign with a code when the policy asks for it. */
@Component({
  selector: 'app-er-policy-read',
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="c-meta m-b-12">{{ data.category }} · {{ 'er.version' | translate: { n: data.version } }} · {{ data.publishedAt | date: 'yyyy-MM-dd' }}</div>
      <div class="doc-text">{{ data.content }}</div>
      <div class="m-t-12" *ngIf="data.fileName"><button mat-stroked-button (click)="download()"><mat-icon>download</mat-icon>{{ data.fileName }}</button></div>
      <div class="callout ok m-t-12" *ngIf="data.myAcknowledgedAt">{{ 'er.ackedOn' | translate: { d: (data.myAcknowledgedAt | date: 'yyyy-MM-dd HH:mm') } }}</div>
      <mat-checkbox class="d-block m-t-12" *ngIf="canAck" [(ngModel)]="read">{{ 'er.iHaveRead' | translate }}</mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button>
      <button mat-flat-button color="primary" *ngIf="canAck" [disabled]="!read || busy" (click)="ack()">
        <mat-icon>{{ data.requiresSignature ? 'draw' : 'check' }}</mat-icon>{{ (data.requiresSignature ? 'er.signAck' : 'er.acknowledge') | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class PolicyReadDialogComponent {
  read = false;
  busy = false;
  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, private ref: MatDialogRef<PolicyReadDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ErPolicy) {}

  get canAck(): boolean {
    return this.data.requiresAcknowledgement && !this.data.myAcknowledgedAt;
  }

  download(): void {
    downloadErFile(this.http, this.alert, this.data.fileId!, this.data.fileName!);
  }

  ack(): void {
    if (this.data.requiresSignature) {
      this.dialog
        .open(SignDialogComponent, { width: '640px', data: { type: 'Policy', id: this.data.id, title: this.data.title, text: this.data.title + '\n\n' + this.data.content } })
        .afterClosed()
        .subscribe((ok) => ok && this.ref.close(true));
      return;
    }
    this.busy = true;
    this.http.POST(Api.acknowledgePolicy, this.data.id).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'er.acknowledgedDone')) this.ref.close(true);
    });
  }
}

/** New complaint to HR (optionally anonymous). */
@Component({
  selector: 'app-er-complaint-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'er.newComplaint' | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.categoryLabel' | translate }}</mat-label>
        <mat-select [(ngModel)]="m.category">
          <mat-option *ngFor="let c of categories" [value]="c">{{ ('er.complaintCategory.' + c) | translate }}</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.subject' | translate }}</mat-label>
        <input matInput [(ngModel)]="m.subject" maxlength="200" required />
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'er.details' | translate }}</mat-label>
        <textarea matInput rows="6" [(ngModel)]="m.details" maxlength="4000" required></textarea>
      </mat-form-field>
      <mat-checkbox [(ngModel)]="aboutSomeone" class="d-block m-b-12">{{ 'er.aboutEmployee' | translate }}</mat-checkbox>
      <app-er-colleague-search *ngIf="aboutSomeone" (picked)="against = $event"></app-er-colleague-search>
      <mat-checkbox [(ngModel)]="m.isAnonymous" class="d-block m-t-12">{{ 'er.sendAnonymous' | translate }}</mat-checkbox>
      <div class="ess-note" *ngIf="m.isAnonymous">{{ 'er.anonymousHint' | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.subject.trim() || !m.details.trim() || saving" (click)="save()">{{ 'er.send' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class ComplaintDialogComponent {
  categories = COMPLAINT_CATEGORIES;
  m: any = { category: 'Other', subject: '', details: '', isAnonymous: false };
  aboutSomeone = false;
  against: PerfPerson | null = null;
  saving = false;
  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<ComplaintDialogComponent>) {}
  save(): void {
    this.saving = true;
    this.http.POST(Api.complaint, { ...this.m, againstUserId: this.aboutSomeone ? this.against?.id ?? null : null }).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'er.complaintSent')) this.ref.close(true);
    });
  }
}
