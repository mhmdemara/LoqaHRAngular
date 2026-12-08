import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RecruitmentController } from 'src/base/APIs/RecruitmentController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { RecFile, fileSize } from '../recruitment.models';

/**
 * Attachments of a recruitment record. Files are never public: they are downloaded through the
 * authorised API endpoint (blob) and saved by the browser.
 */
@Component({
  selector: 'app-rec-files',
  template: `
    <div class="rec-files">
      <div class="rec-file" *ngFor="let f of files">
        <mat-icon class="rec-file-icon">{{ f.contentType.includes('pdf') ? 'picture_as_pdf' : f.contentType.includes('image') ? 'image' : 'description' }}</mat-icon>
        <div class="rec-file-body">
          <a class="f-w-600 cursor-pointer text-primary" (click)="download(f)">{{ f.fileName }}</a>
          <span class="ess-sub">{{ 'recruitment.enums.fileCategory.' + f.category | translate }} · {{ size(f.sizeBytes) }} · {{ f.uploadedAt | localizedDate: 'dd/MM/yyyy' }}</span>
        </div>
        <button mat-icon-button (click)="download(f)" [matTooltip]="'actions.download' | translate"><mat-icon>download</mat-icon></button>
        <button mat-icon-button color="warn" *ngIf="canDelete" (click)="remove(f)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
      </div>
      <div class="text-muted" *ngIf="!files?.length">{{ 'recruitment.files.none' | translate }}</div>

      <div class="rec-upload" *ngIf="canUpload && categories.length">
        <mat-form-field appearance="outline" class="rec-upload-cat">
          <mat-label>{{ 'recruitment.files.category' | translate }}</mat-label>
          <mat-select [(value)]="category">
            <mat-option *ngFor="let c of categories" [value]="c">{{ 'recruitment.enums.fileCategory.' + c | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <input #picker type="file" hidden [accept]="accept" (change)="upload(picker)" />
        <button mat-stroked-button color="primary" type="button" (click)="picker.click()" [disabled]="busy">
          <mat-icon>upload_file</mat-icon> {{ 'recruitment.files.upload' | translate }}
        </button>
        <span class="ess-sub">{{ 'recruitment.files.hint' | translate }}</span>
      </div>
    </div>`,
})
export class RecFilesComponent {
  @Input() entity!: string;
  @Input() entityId!: number;
  @Input() files: RecFile[] | null | undefined = [];
  @Input() canUpload = false;
  @Input() canDelete = false;
  @Input() categories: string[] = [];
  @Output() changed = new EventEmitter<void>();

  category = '';
  busy = false;
  accept = '.pdf,.doc,.docx,.jpg,.jpeg,.png,.xlsx';

  constructor(private http: HttpService, private alert: AlertService) {}

  size = fileSize;

  upload(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { this.alert.error('recruitment.files.tooLarge'); return; }
    const fd = new FormData();
    fd.append('entity', this.entity);
    fd.append('entityId', String(this.entityId));
    fd.append('category', this.category || this.categories[0]);
    fd.append('file', file, file.name);
    this.busy = true;
    this.http.POST(RecruitmentController.uploadFile, fd, [], true).subscribe((res) => {
      this.busy = false;
      if (this.alert.fromResponse(res, 'recruitment.files.uploaded')) this.changed.emit();
    });
  }

  download(f: RecFile): void {
    this.http.GETFile(RecruitmentController.downloadFile(f.id)).subscribe({
      next: (blob) => saveBlob(blob, f.fileName),
      error: () => this.alert.error('recruitment.files.notAvailable'),
    });
  }

  async remove(f: RecFile): Promise<void> {
    if (!(await this.alert.confirm('recruitment.files.confirmDelete', { name: f.fileName }, 'actions.delete', true))) return;
    this.http.POST(RecruitmentController.deleteFile(f.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.deletedSuccessfully')) this.changed.emit();
    });
  }
}

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
