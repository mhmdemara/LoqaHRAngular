import { Component, Inject } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';

export interface ActionCommentDialogData {
  action?: 'Approve' | 'Reject';
  /** bulk: the number of requests the comment applies to */
  count?: number;
}

/** Asks for the approve / reject comment. Closes with the comment text (or nothing when cancelled). */
@Component({
  selector: 'app-action-comment-dialog',
  templateUrl: './action-comment-dialog.component.html',
  styleUrls: ['./action-comment-dialog.component.scss'],
})
export class ActionCommentDialogComponent {
  comment = new FormControl('');
  action: 'Approve' | 'Reject';
  count = 0;

  constructor(
    @Inject(MAT_DIALOG_DATA) data: ActionCommentDialogData | null,
    private dialogRef: MatDialogRef<ActionCommentDialogComponent>,
    public directionService: DirectionService
  ) {
    this.action = data?.action ?? 'Approve';
    this.count = data?.count ?? 0;
  }

  get isReject(): boolean {
    return this.action === 'Reject';
  }

  submit() {
    const value = (this.comment.value ?? '').trim();
    if (!value) {
      this.comment.setValue('');
      this.comment.markAsTouched();
      return;
    }
    this.dialogRef.close(value);
  }
}
