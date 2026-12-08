import { Injectable } from '@angular/core';

/**
 * Carries the phone number (step 1) and the verified OTP (step 2) to the next pages.
 * Kept in memory + sessionStorage (survives a refresh, cleared when the tab closes);
 * never put in the URL.
 */
@Injectable({ providedIn: 'root' })
export class ForgotPasswordState {
  private readonly key = 'loqa.forgotPassword';
  private data: { phoneNumber?: string; otp?: string; sentAt?: number } = {};

  constructor() {
    try {
      this.data = JSON.parse(sessionStorage.getItem(this.key) || '{}');
    } catch {
      this.data = {};
    }
  }

  get phoneNumber(): string | undefined {
    return this.data.phoneNumber;
  }
  get otp(): string | undefined {
    return this.data.otp;
  }
  /** when the last code was sent (ms), for the resend countdown */
  get sentAt(): number | undefined {
    return this.data.sentAt;
  }

  setPhone(phoneNumber: string) {
    this.data = { phoneNumber, sentAt: Date.now() };
    this.save();
  }

  markResent() {
    this.data.sentAt = Date.now();
    this.save();
  }

  setOtp(otp: string) {
    this.data.otp = otp;
    this.save();
  }

  clear() {
    this.data = {};
    try {
      sessionStorage.removeItem(this.key);
    } catch {}
  }

  private save() {
    try {
      sessionStorage.setItem(this.key, JSON.stringify(this.data));
    } catch {}
  }
}

/** Arabic-Indic / Persian digits -> Latin, spaces and dashes removed */
export function normalizeDigits(v: string): string {
  return (v || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s-]/g, '')
    .trim();
}

/** "+966 5•• ••• 34" style mask for showing where the code went */
export function maskPhone(v?: string): string {
  if (!v) return '';
  if (v.length <= 4) return v;
  return v.slice(0, Math.min(4, v.length - 4)) + '•'.repeat(Math.max(v.length - 6, 2)) + v.slice(-2);
}
