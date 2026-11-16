import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CollectionMode } from '../../models/booking.model';
import { LocationService } from '../location.service';
import { SlotDay, SlotService } from '../slot.service';
import { API_URL } from './api';

/** Real availability from the backend for the user's chosen city (times are India local time). */
@Injectable()
export class HttpSlotService extends SlotService {
  private readonly http = inject(HttpClient);
  private readonly location = inject(LocationService);

  getDays(mode: CollectionMode, days = 7): Observable<SlotDay[]> {
    const city = this.location.city().slug;
    return this.http.get<SlotDay[]>(`${API_URL}/slots`, { params: { mode, days, ...(city ? { city } : {}) } });
  }
}
