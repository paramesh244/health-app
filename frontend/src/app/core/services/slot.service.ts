import { Observable } from 'rxjs';
import { CollectionMode, Slot } from '../models/booking.model';

export interface SlotDay {
  date: string;
  slots: Slot[];
}

/** Collection slots per day, today first. MockSlotService or HttpSlotService, chosen by IS_MOCK. */
export abstract class SlotService {
  abstract getDays(mode: CollectionMode, days?: number): Observable<SlotDay[]>;
}
