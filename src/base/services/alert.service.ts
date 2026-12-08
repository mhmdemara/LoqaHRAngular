import { BRAND_COLORS } from 'src/base/config/brand';
import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import Swal, { SweetAlertIcon } from 'sweetalert2';
import { LocalStorageEnum } from '../enums/LocalStorageEnum';
import { ResponseDTO } from '../models/ResponseDTO';

/**
 * Translated SweetAlert helpers. Accepts a translation key or a plain text (server messages).
 *   this.alert.success('shared.savedSuccessfully');
 *   this.alert.fromResponse(res);                 // shows res.message (+ validation list) on failure
 *   if (await this.alert.confirm('evaluation.cycles.confirmLaunch')) { ... }
 */
@Injectable({ providedIn: 'root' })
export class AlertService {
  constructor(private translate: TranslateService) {}

  /** Translates a key, or returns the text itself when it is not a key. */
  t(keyOrText: string | null | undefined, params?: object): string {
    if (!keyOrText) return '';
    const v = this.translate.instant(keyOrText, params);
    return v ?? keyOrText;
  }

  success(keyOrText: string = 'shared.savedSuccessfully', params?: object) {
    return this.toast('success', keyOrText, params);
  }

  info(keyOrText: string, params?: object) {
    return this.toast('info', keyOrText, params);
  }

  error(keyOrText: string = 'errorMsg.general', details?: string[] | null) {
    return Swal.fire({
      icon: 'error',
      title: this.t('shared.error'),
      html: this.html(this.t(keyOrText), details),
      confirmButtonText: this.t('actions.ok'),
      confirmButtonColor: BRAND_COLORS.primary.main,
      customClass: { popup: this.dirClass() },
    });
  }

  /** Shows an error for a failed response; returns true when the response is successful. */
  fromResponse(res: ResponseDTO | null | undefined, successKey?: string): boolean {
    if (res?.isSuccess) {
      if (successKey) this.success(successKey);
      return true;
    }
    const details = Array.isArray(res?.error) ? (res!.error as string[]) : Array.isArray(res?.data) ? (res!.data as string[]) : null;
    this.error(res?.message || 'errorMsg.general', details);
    return false;
  }

  async confirm(keyOrText: string, params?: object, confirmKey: string = 'actions.confirm', danger = false): Promise<boolean> {
    const r = await Swal.fire({
      icon: danger ? 'warning' : 'question',
      text: this.t(keyOrText, params),
      showCancelButton: true,
      confirmButtonText: this.t(confirmKey),
      cancelButtonText: this.t('actions.cancel'),
      confirmButtonColor: danger ? BRAND_COLORS.danger.main : BRAND_COLORS.primary.main,
      reverseButtons: this.isRtl(),
      customClass: { popup: this.dirClass() },
    });
    return r.isConfirmed;
  }

  private toast(icon: SweetAlertIcon, keyOrText: string, params?: object) {
    return Swal.fire({
      toast: true,
      position: this.isRtl() ? 'top-start' : 'top-end',
      icon,
      title: this.t(keyOrText, params),
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      customClass: { popup: this.dirClass() },
    });
  }

  private html(message: string, details?: string[] | null): string {
    const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
    let h = `<div>${esc(message)}</div>`;
    if (details?.length) h += `<ul class="swal-details">${details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`;
    return h;
  }

  private isRtl(): boolean {
    return localStorage.getItem(LocalStorageEnum.displayDirection) === 'rtl';
  }

  private dirClass(): string {
    return this.isRtl() ? 'swal-rtl' : '';
  }
}
