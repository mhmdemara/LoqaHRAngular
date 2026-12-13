import { Component, Injector, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { ReasonDialogData, RecReasonDialogComponent, RecruitmentAccessService } from '../common/recruitment-common';
import { Channel, Opening, PostingChannels, RecAccess, Stages } from '../recruitment.models';
import { RecAiJdDialogComponent } from '../ai/ai.components';

/** Job opening details: status actions, channels, pipeline counts, history. */
@Component({
  selector: 'app-rec-opening-details',
  templateUrl: './opening-details.component.html',
})
export class OpeningDetailsComponent extends BaseService implements OnInit {
  id = 0;
  o?: Opening;
  access?: RecAccess;
  loading = false;
  channels = PostingChannels;
  stages = Stages;
  newChannel: Partial<Channel> = { channel: 'LinkedIn' };

  constructor(public override injector: Injector, private http: HttpService, private alert: AlertService, private dialog: MatDialog, private rec: RecruitmentAccessService) {
    super(injector);
  }

  ngOnInit(): void {
    this.rec.access().subscribe((a) => (this.access = a));
    this.activatedRoute.paramMap.subscribe((p) => {
      this.id = +(p.get('id') ?? 0);
      this.load();
    });
  }

  load(): void {
    this.loading = true;
    this.http.GET(RecruitmentController.getOpening(this.id)).subscribe((res) => {
      this.loading = false;
      if (this.alert.fromResponse(res)) this.o = res.data;
      else this.router.navigate(['/recruitment/openings']);
    });
  }

  get portalUrl(): string {
    return this.o?.portalPath ? location.origin + this.o.portalPath : '';
  }

  get totalApplications(): number {
    return Object.values(this.o?.applicationsByStage ?? {}).reduce((a, b) => a + b, 0);
  }

  count(stage: string): number {
    return this.o?.applicationsByStage?.[stage] ?? 0;
  }

  async copyLink(): Promise<void> {
    try { await navigator.clipboard.writeText(this.portalUrl); this.alert.success('recruitment.openings.linkCopied'); } catch { /* ignore */ }
  }

  async simple(action: 'approve' | 'publish' | 'resume', confirmKey: string, doneKey: string): Promise<void> {
    if (!(await this.alert.confirm(confirmKey))) return;
    this.http.POST(RecruitmentController.openingAction(action, this.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, doneKey)) this.load();
    });
  }

  withReason(action: 'hold' | 'close' | 'cancel' | 'extend'): void {
    const data: ReasonDialogData = {
      titleKey: 'recruitment.openings.action.' + action,
      messageKey: 'recruitment.openings.actionHint.' + action,
      danger: action !== 'extend',
      required: action !== 'extend',
      dateLabelKey: action === 'extend' ? 'recruitment.openings.newCloseDate' : undefined,
    };
    this.dialog.open(RecReasonDialogComponent, { width: '480px', maxWidth: '95vw', data }).afterClosed().subscribe((r) => {
      if (!r) return;
      const body = action === 'extend' ? { closeDate: r.date, reason: r.reason } : { reason: r.reason };
      this.http.POST(RecruitmentController.openingAction(action, this.id), body).subscribe((res) => {
        if (this.alert.fromResponse(res, 'recruitment.openings.done.' + action)) this.load();
      });
    });
  }

  addChannel(): void {
    if (!this.newChannel.channel) return;
    this.http.POST(RecruitmentController.saveChannel(this.id), { id: 0, ...this.newChannel }).subscribe((res) => {
      if (!this.alert.fromResponse(res, 'shared.savedSuccessfully')) return;
      this.newChannel = { channel: 'LinkedIn' };
      this.load();
    });
  }

  async removeChannel(c: Channel): Promise<void> {
    if (!(await this.alert.confirm('recruitment.openings.confirmRemoveChannel', undefined, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.removeChannel(this.id, c.id)).subscribe((res) => {
      if (this.alert.fromResponse(res)) this.load();
    });
  }

  /** Link with a campaign code: applications coming through it get the channel as source. */
  channelLink(c: Channel): string {
    return this.portalUrl && c.campaignCode ? `${this.portalUrl}?c=${encodeURIComponent(c.campaignCode)}` : '';
  }

  /** AI job description writer; applying it reloads the opening. */
  aiDescription(): void {
    if (!this.o) return;
    const o = this.o as any;
    this.dialog
      .open(RecAiJdDialogComponent, {
        width: '760px',
        maxWidth: '96vw',
        data: {
          openingId: o.id, title: o.title, department: o.departmentName, employmentType: o.employmentType, location: o.workLocation,
          minExperienceYears: o.minExperienceYears, canApply: !!o.canEdit,
        },
      })
      .afterClosed()
      .subscribe((applied) => applied && this.load());
  }
}
