import { Component, Input } from '@angular/core';

const TONES: Record<string, string> = {
  // green
  Approved: 'success', Completed: 'success', Accepted: 'success', Passed: 'success', Verified: 'success', Published: 'success', CheckedIn: 'success', Active: 'success',
  // yellow
  Pending: 'warning', PendingApproval: 'warning', Negotiation: 'warning', OnHold: 'warning', Ready: 'primary', UnderReview: 'primary', InProgress: 'warning', Draft: 'warning',
  // red
  Rejected: 'error', Cancelled: 'error', Withdrawn: 'error', NoShow: 'error', Failed: 'error', Canceled: 'error', CheckedOut: 'error', Banned: 'error', Revoked: 'error',
  // purple
  Submitted: 'primary', Scheduled: 'primary', Sent: 'primary', Viewed: 'primary', Launched: 'primary',
  // grey
  Forwarded: 'primary', Reassigned: 'primary', Delegated: 'primary', Escalated: 'warning',
  Skipped: 'muted', Closed: 'muted', Superseded: 'muted', Waived: 'muted', Expired: 'muted', NotSubmitted: 'muted', InActive: 'muted', AutoCheckedOut: 'muted',
};

/**
 * Translated, colored status label used across the app.
 *   <app-status-badge [status]="element.status"></app-status-badge>
 * Text = translation of "statuses.<status>"; unknown statuses fall back to the raw value.
 */
@Component({
  selector: 'app-status-badge',
  template: `<span class="ess-badge" [ngClass]="cls">{{ ('statuses.' + status) | translate }}</span>`,
})
export class StatusBadgeComponent {
  @Input() status: string | null | undefined = '';
  /** Force a tone (success | warning | error | primary | muted). */
  @Input() tone?: string;

  get cls(): string {
    switch (this.tone ?? TONES[this.status ?? ''] ?? 'muted') {
      case 'success': return 'bg-light-success text-success';
      case 'warning': return 'bg-light-warning text-warning';
      case 'error': return 'bg-light-error text-error';
      case 'primary': return 'bg-light-primary text-primary';
      default: return 'bg-light text-muted';
    }
  }
}
