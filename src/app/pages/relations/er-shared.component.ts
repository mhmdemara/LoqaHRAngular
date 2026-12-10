import { Component, EventEmitter, Inject, Input, OnDestroy, Output } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged, filter, switchMap } from 'rxjs';
import { WorkflowDelegationController } from 'src/base/APIs/WorkflowDelegationController';
import { PerfPerson } from '../performance/performance.models';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { EmployeeRelationsController } from 'src/base/APIs/EmployeeRelationsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { saveBlob } from '../recruitment/shared/rec-files.component';
import { ErLetter, PenaltyType, SignedDocumentType, erTone } from './relations.models';

/** Colored status chip: text = "<prefix>.<s>". */
@Component({
  selector: 'app-er-status',
  template: `<span class="pst" [ngClass]="tone(s)">{{ (prefix + '.' + s) | translate }}</span>`,
  styleUrls: ['./relations.scss'],
})
export class ErStatusComponent {
  @Input() s: string | null | undefined = '';
  @Input() prefix = 'er.caseStatus';
  tone = erTone;
}

/** A penalty in words: "Deduction of 25% of a day's wage". */
@Component({
  selector: 'app-er-penalty',
  template: `<span>{{ ('er.penaltyText.' + type) | translate: { v: value } }}</span>`,
})
export class ErPenaltyComponent {
  @Input() type: PenaltyType | null | undefined = 'Warning';
  @Input() value: number | null | undefined = 0;
}

/** Downloads a case / policy file. */
export function downloadErFile(http: HttpService, alert: AlertService, id: number, name: string): void {
  http.GETFile(EmployeeRelationsController.downloadFile, [{ key: 'fileId', value: id }]).subscribe({
    next: (b) => saveBlob(b, name),
    error: () => alert.error('records.fileNotAvailable'),
  });
}

export interface SignDialogData {
  type: SignedDocumentType;
  id: number;
  title: string;
  text: string;
}

/** Internal e-signature: the text, then a one-time code sent by e-mail (or app notification). */
@Component({
  selector: 'app-er-sign-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'er.sign.title' | translate }} — {{ data.title }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="doc-text">{{ data.text }}</div>
      <div class="callout m-t-12">{{ 'er.sign.hint' | translate }}</div>
      <ng-container *ngIf="sent">
        <div class="callout ok">
          {{ (sent.channel === 'Email' ? 'er.sign.sentEmail' : 'er.sign.sentPush') | translate: { to: sent.sentTo } }}
        </div>
        <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
          <mat-label>{{ 'er.sign.code' | translate }}</mat-label>
          <input matInput [(ngModel)]="code" maxlength="6" inputmode="numeric" autocomplete="one-time-code" dir="ltr" class="otp" />
        </mat-form-field>
      </ng-container>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-stroked-button *ngIf="sent" [disabled]="busy" (click)="send()">{{ 'er.sign.resend' | translate }}</button>
      <button mat-flat-button color="primary" *ngIf="!sent" [disabled]="busy" (click)="send()"><mat-icon>lock</mat-icon>{{ 'er.sign.sendCode' | translate }}</button>
      <button mat-flat-button color="primary" *ngIf="sent" [disabled]="busy || code.trim().length !== 6" (click)="confirm()"><mat-icon>draw</mat-icon>{{ 'er.sign.confirm' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class SignDialogComponent {
  sent: { channel: string; sentTo?: string; expiresAt: string } | null = null;
  code = '';
  busy = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<SignDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: SignDialogData) {}

  send(): void {
    this.busy = true;
    this.http.POST(EmployeeRelationsController.signCode, { documentType: this.data.type, documentId: this.data.id }).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res)) this.sent = res.data;
    });
  }

  confirm(): void {
    this.busy = true;
    this.http.POST(EmployeeRelationsController.sign, { documentType: this.data.type, documentId: this.data.id, code: this.code.trim() }).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'er.sign.done')) this.ref.close(true);
    });
  }
}

/** A letter: its text, the signature (hash check) or the refusal; the employee signs it from here. */
@Component({
  selector: 'app-er-letter-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.letter.subject }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="c-meta m-b-12">
        {{ data.letter.letterNumber }} · {{ ('er.letterType.' + data.letter.type) | translate }} · {{ data.letter.issuedAt | date: 'yyyy-MM-dd' }}
        <ng-container *ngIf="!data.mine"> · {{ data.letter.employee.name }}</ng-container>
      </div>
      <div class="doc-text">{{ data.letter.body }}</div>
      <div class="callout ok m-t-12" *ngIf="data.letter.signature as s">
        <b>{{ 'er.sign.signedOn' | translate: { d: (s.signedAt | date: 'yyyy-MM-dd HH:mm') } }}</b>
        <span class="hash" dir="ltr">SHA-256 {{ s.documentHash }}</span>
        <span *ngIf="s.ipAddress" dir="ltr"> · IP {{ s.ipAddress }}</span> · {{ ('er.sign.channel.' + s.channel) | translate }}
        <div [class.danger-text]="!s.isValid">{{ (s.isValid ? 'er.sign.valid' : 'er.sign.invalid') | translate }}</div>
      </div>
      <div class="callout warn m-t-12" *ngIf="data.letter.refusedAt">
        <b>{{ 'er.refusedOn' | translate: { d: (data.letter.refusedAt | date: 'yyyy-MM-dd') } }}</b>{{ data.letter.refusalNote }}
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.close' | translate }}</button>
      <button mat-flat-button color="primary" *ngIf="data.mine && data.letter.requiresSignature && !data.letter.signedAt" (click)="sign()">
        <mat-icon>draw</mat-icon>{{ 'er.sign.signLetter' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./relations.scss'],
})
export class LetterDialogComponent {
  constructor(private dialog: MatDialog, private ref: MatDialogRef<LetterDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: { letter: ErLetter; mine: boolean }) {}

  sign(): void {
    const l = this.data.letter;
    this.dialog
      .open(SignDialogComponent, { width: '640px', data: { type: 'Letter', id: l.id, title: l.letterNumber, text: l.subject + '\n\n' + l.body } })
      .afterClosed()
      .subscribe((ok) => ok && this.ref.close(true));
  }
}

/** Any employee of the company (for an employee's complaint): search by name or number, 2 letters at least. */
@Component({
  selector: 'app-er-colleague-search',
  template: `
    <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
      <mat-label>{{ 'er.whichEmployee' | translate }}</mat-label>
      <input matInput [matAutocomplete]="auto" [(ngModel)]="text" (ngModelChange)="typed($event)" />
      <mat-icon matSuffix>search</mat-icon>
      <mat-autocomplete #auto="matAutocomplete" (optionSelected)="picked.emit($event.option.value)" [displayWith]="show">
        <mat-option *ngFor="let p of results" [value]="p">{{ p.name }} <small class="muted-text">{{ p.code }}</small></mat-option>
      </mat-autocomplete>
    </mat-form-field>
  `,
})
export class ColleagueSearchComponent implements OnDestroy {
  @Output() picked = new EventEmitter<PerfPerson | null>();
  text: any = '';
  results: PerfPerson[] = [];
  private search$ = new Subject<string>();
  private sub = this.search$
    .pipe(debounceTime(300), filter((v) => v.trim().length >= 2), distinctUntilChanged(), switchMap((v) => this.http.GET(WorkflowDelegationController.searchUsers, [{ key: 'search', value: v.trim() }])))
    .subscribe((res) => (this.results = res?.isSuccess ? res.data : []));

  constructor(private http: HttpService) {}

  show = (p: PerfPerson | string | null): string => (typeof p === 'string' ? p : p?.name ?? '');

  typed(v: any): void {
    if (typeof v !== 'string') return;
    this.picked.emit(null);
    this.search$.next(v);
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
