import { formatDate } from '@angular/common';
import { ChangeDetectorRef, Pipe, PipeTransform } from '@angular/core';
import { Subscription } from 'rxjs';
import { DirectionService } from 'src/app/services/layout/direction.service';

@Pipe({
  name: 'localizedDate',
  pure: false, // 👈 this makes the pipe re-evaluate on every change detection
})
export class LocalizedDatePipe implements PipeTransform {
  private locale: string = 'en-US';
  private lastValue: any;
  private lastFormat: string;
  private lastResult: string = '';
  private sub: Subscription;
  constructor(
    private langService: DirectionService,
    private cdr: ChangeDetectorRef
  ) {
    this.sub = this.langService.lang$.subscribe((lang) => {
      this.locale = lang || 'en-US';
      this.lastResult = ''; // force recalculation
      this.cdr.markForCheck(); // mark pipe for change detection
    });
  }

  transform(value: any, format: any): string {
    if (!value) return '';

    // Avoid redundant formatting
    if (
      value === this.lastValue &&
      format === this.lastFormat &&
      this.lastResult
    ) {
      return this.lastResult;
    }

    try {
      let dateValue: Date;

      if (value instanceof Date) {
        dateValue = value;
      } else if (typeof value === 'string') {
        // Handle DD/MM/YYYY format
        if (value.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
          const [day, month, year] = value.split('/').map(Number);
          dateValue = new Date(year, month - 1, day);
        } else {
          dateValue = new Date(value);
        }
      } else {
        dateValue = new Date(value);
      }

      // Validate date
      if (isNaN(dateValue.getTime())) {
        console.warn('Invalid date passed to localizedDate:', value);
        return '';
      }

      const formatted = formatDate(dateValue, format, this.locale);

      if (this.locale.startsWith('ar')) {
        return this.convertToArabicIndicDigits(formatted);
      }

      this.lastValue = value;
      this.lastFormat = format;
      this.lastResult = formatted;
      return formatted;
    } catch (e) {
      console.warn('Error formatting date:', value, e);
      return '';
    }
  }
  
  private convertToArabicIndicDigits(input: string): string {
    const arabicIndicDigits = [
      '٠',
      '١',
      '٢',
      '٣',
      '٤',
      '٥',
      '٦',
      '٧',
      '٨',
      '٩',
    ];
    return input.replace(/\d/g, (d) => arabicIndicDigits[parseInt(d, 10)]);
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }
}
