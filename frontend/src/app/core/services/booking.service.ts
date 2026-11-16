import { Signal, computed } from '@angular/core';
import { Observable } from 'rxjs';
import { Booking, BookingStatus, Slot } from '../models/booking.model';

export type NewBooking = Omit<Booking, 'id' | 'createdAt' | 'status' | 'timeline'>;

export const STATUS_FLOW: { status: BookingStatus; label: string; home: string; lab: string }[] = [
  { status: 'booked', label: 'Booked', home: 'Booking confirmed', lab: 'Booking confirmed' },
  { status: 'assigned', label: 'eMedic assigned', home: 'eMedic assigned', lab: 'Centre notified' },
  { status: 'en-route', label: 'On the way', home: 'eMedic on the way', lab: 'Check-in at centre' },
  { status: 'collected', label: 'Collected', home: 'Sample collected', lab: 'Sample collected' },
  { status: 'processing', label: 'Processing', home: 'Processing at lab', lab: 'Processing at lab' },
  { status: 'report-ready', label: 'Report ready', home: 'Reports ready', lab: 'Reports ready' },
];

export const isActive = (b: Booking) => !['report-ready', 'cancelled'].includes(b.status);

/**
 * The signed-in user's bookings. MockBookingService (localStorage, simulated eMedic assignment) or
 * HttpBookingService (backend), chosen by IS_MOCK. `reschedule`/`cancel` show their own toasts.
 */
export abstract class BookingService {
  abstract readonly bookings: Signal<Booking[]>;
  readonly sorted = computed(() => [...this.bookings()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  readonly active = computed(() => this.sorted().filter(isActive));

  /** Loads the signed-in user's bookings; called by the app initializer. */
  abstract load(): Promise<void>;

  find(id: string): Booking | undefined {
    return this.bookings().find((b) => b.id === id);
  }

  /** Errors are `Error`s with a user-facing message (and `code` in API mode, e.g. SLOT_FULL). */
  abstract create(data: NewBooking): Observable<Booking>;
  abstract reschedule(id: string, slot: Slot): void;
  abstract cancel(id: string, reason: string): void;
}
