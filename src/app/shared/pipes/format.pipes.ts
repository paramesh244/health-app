import { Pipe, PipeTransform } from '@angular/core';
import { fromIsoDate } from '../../core/utils/id';

/** ₹ with Indian digit grouping, no decimals. */
@Pipe({ name: 'inr' })
export class InrPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value == null ? '' : '₹' + Math.round(value).toLocaleString('en-IN');
  }
}

/** Report turnaround: 6 → "6 hours", 24 → "24 hours", 72 → "3 days". */
@Pipe({ name: 'tat' })
export class TatPipe implements PipeTransform {
  transform(hours: number): string {
    return hours > 24 ? `${Math.round(hours / 24)} days` : `${hours} hours`;
  }
}

/** "07:30" → "7:30 AM". */
@Pipe({ name: 'time12' })
export class Time12Pipe implements PipeTransform {
  transform(hhmm: string): string {
    const [h, m] = hhmm.split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
  }
}

/** yyyy-mm-dd → "Today" / "Tomorrow" / "Sat, 7 Nov". */
@Pipe({ name: 'relDay' })
export class RelativeDayPipe implements PipeTransform {
  transform(iso: string, long = false): string {
    const d = fromIsoDate(iso.slice(0, 10));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
    const formatted = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', ...(long ? { year: 'numeric' } : {}) });
    if (diff === 0) return long ? `Today, ${formatted}` : 'Today';
    if (diff === 1) return long ? `Tomorrow, ${formatted}` : 'Tomorrow';
    if (diff === -1) return long ? `Yesterday, ${formatted}` : 'Yesterday';
    return formatted;
  }
}

/** 1 → "1 parameter", 3 → "3 parameters". */
@Pipe({ name: 'count' })
export class CountPipe implements PipeTransform {
  transform(n: number, singular: string, plural = singular + 's'): string {
    return `${n} ${n === 1 ? singular : plural}`;
  }
}
