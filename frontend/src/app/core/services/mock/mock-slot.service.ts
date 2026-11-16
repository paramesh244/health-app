import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { CollectionMode, Slot } from '../../models/booking.model';
import { toIsoDate } from '../../utils/id';
import { SlotDay, SlotService } from '../slot.service';

const HOME_HOURS = [6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20];
const LAB_HOURS = [7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19];

const fmt = (h: number, m = 0) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const period = (h: number): Slot['period'] => (h < 12 ? 'Morning' : h < 16 ? 'Afternoon' : 'Evening');

/** Mock slots (IS_MOCK=true). */
@Injectable()
export class MockSlotService extends SlotService {
  /** Deterministic pseudo-availability so the same slot is always full/free in a session. */
  getDays(mode: CollectionMode, days = 7): Observable<SlotDay[]> {
    const now = new Date();
    const result: SlotDay[] = [];
    for (let d = 0; d < days; d++) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
      const iso = toIsoDate(date);
      const hours = mode === 'home' ? HOME_HOURS : LAB_HOURS;
      const slots: Slot[] = [];

      if (d === 0 && mode === 'home' && now.getHours() >= 6 && now.getHours() < 20) {
        const start = new Date(now.getTime() + 15 * 60_000);
        const end = new Date(now.getTime() + 60 * 60_000);
        slots.push({ id: `${iso}-express`, date: iso, start: fmt(start.getHours(), start.getMinutes()), end: fmt(end.getHours(), end.getMinutes()), period: period(start.getHours()), available: 4, express: true });
      }

      for (const h of hours) {
        if (d === 0 && h <= now.getHours() + 1) continue;
        const seed = (h * 31 + d * 17 + date.getDate()) % 11;
        const end = mode === 'home' ? fmt(h + 1) : fmt(h, 30);
        slots.push({ id: `${iso}-${h}`, date: iso, start: fmt(h), end, period: period(h), available: seed < 2 ? 0 : seed % 5 + 1 });
      }
      result.push({ date: iso, slots });
    }
    return of(result).pipe(delay(300));
  }
}
