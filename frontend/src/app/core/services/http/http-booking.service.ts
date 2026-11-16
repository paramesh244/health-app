import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, filter, firstValueFrom, tap } from 'rxjs';
import { Booking, Slot } from '../../models/booking.model';
import { AuthService } from '../auth.service';
import { BookingService, NewBooking } from '../booking.service';
import { ToastService } from '../toast.service';
import { API_URL, apiErrorMessage, friendlyErrors } from './api';

const BASE = `${API_URL}/me/bookings`;
/** After placing a booking, check for the eMedic assignment this often, this many times. */
const WATCH_EVERY_MS = 4000;
const WATCH_TIMES = 15;
/** Bookings younger than this that are still "booked" are watched, e.g. after a page reload. */
const WATCH_RECENT_MS = 10 * 60_000;

/**
 * Bookings stored on the backend. The server re-validates everything and prices the order itself; the
 * client sends ids plus the total the customer saw (`expectedTotal`) so a price change is never charged silently.
 * The list is refreshed when the user opens booking pages, and a new booking is watched until it is assigned.
 */
@Injectable()
export class HttpBookingService extends BookingService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly items = signal<Booking[]>([]);
  private loadedFor: string | null = null;
  private readonly watching = new Set<string>();
  readonly bookings = this.items.asReadonly();

  constructor() {
    super();
    effect(() => {
      const userId = this.auth.user()?.id ?? null;
      untracked(() => void this.loadFor(userId));
    });
    const sub = inject(Router)
      .events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        if (/^\/(account|booking)\b/.test(e.urlAfterRedirects) && this.auth.user()) void this.refresh();
      });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  load(): Promise<void> {
    return this.loadFor(this.auth.user()?.id ?? null);
  }

  create(data: NewBooking): Observable<Booking> {
    const body = {
      mode: data.mode,
      slotId: data.slot.id,
      addressId: data.mode === 'home' ? data.address?.id : undefined,
      centreId: data.mode === 'lab' ? data.centre?.id : undefined,
      lines: data.lines.map((l) => ({ itemId: l.itemId, patientIds: l.patientIds })),
      couponCode: data.bill.couponCode ?? null,
      paymentMethod: data.payment.method,
      expectedTotal: data.bill.total,
    };
    return this.http.post<Booking>(BASE, body).pipe(
      friendlyErrors,
      tap((b) => {
        this.items.update((list) => [b, ...list.filter((x) => x.id !== b.id)]);
        this.watchUntilAssigned(b.id);
      }),
    );
  }

  reschedule(id: string, slot: Slot): void {
    this.http.post<Booking>(`${BASE}/${id}/reschedule`, { slotId: slot.id }).subscribe({
      next: (b) => {
        this.replace(b);
        this.toast.show('Booking rescheduled');
      },
      error: (err) => this.toast.show(`Couldn't reschedule: ${apiErrorMessage(err)}`, 'error', undefined, 6000),
    });
  }

  cancel(id: string, reason: string): void {
    this.http.post<Booking>(`${BASE}/${id}/cancel`, { reason }).subscribe({
      next: (b) => {
        this.replace(b);
        this.toast.show('Booking cancelled. Refund (if any) in 5–7 days.', 'info');
      },
      error: (err) => this.toast.show(`Couldn't cancel: ${apiErrorMessage(err)}`, 'error', undefined, 6000),
    });
  }

  private async loadFor(userId: string | null): Promise<void> {
    if (userId === this.loadedFor) return;
    this.loadedFor = userId;
    this.items.set([]);
    if (userId) await this.refresh();
  }

  private async refresh(): Promise<void> {
    const userId = this.loadedFor;
    try {
      const list = await firstValueFrom(this.http.get<Booking[]>(BASE));
      if (this.loadedFor !== userId) return;
      this.items.set(list);
      list
        .filter((b) => b.status === 'booked' && Date.now() - Date.parse(b.createdAt) < WATCH_RECENT_MS)
        .forEach((b) => this.watchUntilAssigned(b.id));
    } catch (err) {
      console.error('[api] Could not load bookings', err);
    }
  }

  /** Mirrors the mock's "eMedic assigned a few seconds later" without a permanent poll. One watcher per booking. */
  private watchUntilAssigned(id: string): void {
    if (this.watching.has(id)) return;
    this.watching.add(id);
    const check = (attempt: number) =>
      setTimeout(() => {
        if (!this.auth.user()) {
          this.watching.delete(id);
          return;
        }
        this.http.get<Booking>(`${BASE}/${id}`).subscribe({
          next: (b) => {
            this.replace(b);
            if (b.status === 'booked' && attempt < WATCH_TIMES) check(attempt + 1);
            else this.watching.delete(id);
          },
          error: () => {
            this.watching.delete(id);
          },
        });
      }, WATCH_EVERY_MS);
    check(1);
  }

  private replace(b: Booking): void {
    this.items.update((list) => list.map((x) => (x.id === b.id ? b : x)));
  }
}
