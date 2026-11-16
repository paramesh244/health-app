import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, tap } from 'rxjs';
import { Booking, Slot } from '../../models/booking.model';
import { seedBookings } from '../../../data/mock/account-seed';
import { uid } from '../../utils/id';
import { BookingService, NewBooking } from '../booking.service';
import { persistedSignal } from '../persisted-signal';
import { ToastService } from '../toast.service';

const EMEDICS = [
  { name: 'Priya Nair', phone: '+91 98450 22113', rating: 4.9, collections: 2140 },
  { name: 'Imran Shaikh', phone: '+91 99023 18764', rating: 4.8, collections: 1876 },
  { name: 'Lakshmi Rao', phone: '+91 97411 50298', rating: 4.9, collections: 2655 },
];

/** Mock bookings (IS_MOCK=true): kept in localStorage, eMedic assignment simulated after 8 seconds. */
@Injectable()
export class MockBookingService extends BookingService {
  private readonly toast = inject(ToastService);
  readonly bookings = persistedSignal<Booking[]>('bookings', seedBookings);

  load(): Promise<void> {
    return Promise.resolve();
  }

  create(data: NewBooking): Observable<Booking> {
    const now = new Date().toISOString();
    const booking: Booking = {
      ...data,
      id: uid('BK').slice(0, 8),
      createdAt: now,
      status: 'booked',
      timeline: [{ status: 'booked', at: now, note: data.payment.paid ? 'Booking confirmed and paid' : 'Booking confirmed · pay at collection' }],
    };
    return of(booking).pipe(
      delay(1400),
      tap((b) => {
        this.bookings.update((all) => [b, ...all]);
        this.simulateAssignment(b.id);
      }),
    );
  }

  reschedule(id: string, slot: Slot): void {
    this.patch(id, (b) => ({ ...b, slot, timeline: [...b.timeline, { status: b.status, at: new Date().toISOString(), note: `Rescheduled to ${slot.date} · ${slot.start}` }] }));
    this.toast.show('Booking rescheduled');
  }

  cancel(id: string, reason: string): void {
    this.patch(id, (b) => ({ ...b, status: 'cancelled', cancelReason: reason, timeline: [...b.timeline, { status: 'cancelled', at: new Date().toISOString(), note: reason }] }));
    this.toast.show('Booking cancelled. Refund (if any) in 5–7 days.', 'info');
  }

  private patch(id: string, fn: (b: Booking) => Booking): void {
    this.bookings.update((all) => all.map((b) => (b.id === id ? fn(b) : b)));
  }

  /** Mimics the ops team assigning an eMedic a few seconds after booking. */
  private simulateAssignment(id: string): void {
    setTimeout(() => {
      const b = this.find(id);
      if (!b || b.status !== 'booked') return;
      const emedic = b.mode === 'home' ? EMEDICS[Math.floor(Math.random() * EMEDICS.length)] : undefined;
      this.patch(id, (x) => ({
        ...x,
        status: 'assigned',
        emedic,
        timeline: [...x.timeline, { status: 'assigned', at: new Date().toISOString(), note: emedic ? `${emedic.name} will collect your sample` : 'The centre has your booking' }],
      }));
    }, 8000);
  }
}
