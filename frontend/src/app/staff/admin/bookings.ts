import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { STATUS_LABEL } from '../../features/account/status';
import { LocationService } from '../../core/services/location.service';
import { InrPipe, Time12Pipe } from '../../shared/pipes/format.pipes';
import { StaffApi } from '../data/staff-api';
import { BookingQuery } from '../data/staff.models';
import { Pager } from '../ui/pager';
import { StatusBadge } from '../ui/status-badge';
import { loadable } from '../ui/load';
import { today } from '../ui/staff-format';

const SIZE = 25;

/** All bookings with filters kept in the URL (so dashboard links and the back button work). */
@Component({
  selector: 'st-bookings',
  imports: [FormsModule, RouterLink, DatePipe, InrPipe, Time12Pipe, Pager, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head">
      <div><h1>Bookings</h1><p>Find a booking by code, customer phone or name.</p></div>
      <div class="st-actions">
        <button type="button" class="btn btn--ghost btn--sm" (click)="quick({ date: today, status: '' })">Today's collections</button>
        <button type="button" class="btn btn--ghost btn--sm" (click)="quick({ status: 'booked', date: '' })">Needs an eMedic</button>
      </div>
    </div>

    <div class="st-filters">
      <input class="input grow" type="search" placeholder="Code, phone or name" [ngModel]="q.q ?? ''" (ngModelChange)="typed$.next($event)" aria-label="Search" />
      <select class="select" [ngModel]="q.status ?? ''" (ngModelChange)="set({ status: $event })" aria-label="Status">
        <option value="">All statuses</option>
        <option value="active">Active (not done)</option>
        @for (s of statuses; track s.key) { <option [value]="s.key">{{ s.label }}</option> }
      </select>
      <input class="input" type="date" [ngModel]="q.date ?? ''" (ngModelChange)="set({ date: $event })" aria-label="Slot date" />
      <select class="select" [ngModel]="q.mode ?? ''" (ngModelChange)="set({ mode: $event })" aria-label="Mode">
        <option value="">Home & lab</option><option value="home">Home visit</option><option value="lab">Lab visit</option>
      </select>
      <select class="select" [ngModel]="q.city ?? ''" (ngModelChange)="set({ city: $event })" aria-label="City">
        <option value="">All cities</option>
        @for (c of location.cities; track c.slug) { <option [value]="c.slug">{{ c.name }}</option> }
      </select>
      @if (hasFilters()) { <button type="button" class="btn btn--ghost btn--sm" (click)="clear()">Clear</button> }
    </div>

    @if (list.error()) { <p class="st-error">{{ list.error() }}</p> }
    <div class="st-table-wrap">
      <table class="st-table">
        <thead><tr><th>Booking</th><th>Slot</th><th>Customer</th><th>Visit</th><th class="num">Total</th><th>eMedic</th><th>Status</th></tr></thead>
        <tbody>
          @for (b of list.data()?.items ?? []; track b.code) {
            <tr class="st-link" (click)="open(b.code)">
              <td><a class="st-mono strong" [routerLink]="b.code" (click)="$event.stopPropagation()">{{ b.code }}</a><span class="st-sub">{{ b.createdAt | date: 'd MMM, h:mm a' }}</span></td>
              <td class="nowrap">{{ b.slotDate | date: 'EEE d MMM' }}<span class="st-sub">{{ b.slotStart | time12 }} – {{ b.slotEnd | time12 }}</span></td>
              <td>{{ b.customer.name || '—' }}<span class="st-sub">{{ b.customer.phone }}</span></td>
              <td class="nowrap">{{ b.mode === 'home' ? 'Home' : 'Lab' }} · {{ cityName(b.city) }}<span class="st-sub">{{ b.people }} {{ b.people === 1 ? 'person' : 'people' }} · {{ b.tests }} {{ b.tests === 1 ? 'test' : 'tests' }}</span></td>
              <td class="num">{{ b.total | inr }}<span class="st-sub">{{ b.paid ? 'Paid' : 'Pay at visit' }}</span></td>
              <td>{{ b.emedic ?? (b.mode === 'lab' && b.status !== 'booked' ? 'Centre' : '—') }}</td>
              <td><st-status [status]="b.status" /></td>
            </tr>
          } @empty {
            <tr><td colspan="7"><p class="st-empty">{{ list.loading() ? 'Loading…' : 'No bookings match these filters.' }}</p></td></tr>
          }
        </tbody>
      </table>
    </div>
    @if (list.data(); as p) { <st-pager [page]="p.page" [size]="p.size" [total]="p.total" [totalPages]="p.totalPages" (go)="set({ page: $event })" /> }
  `,
})
export class AdminBookings {
  private readonly api = inject(StaffApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly location = inject(LocationService);
  protected readonly today = today();
  protected readonly statuses = Object.entries(STATUS_LABEL).map(([key, v]) => ({ key, label: v.label }));
  protected q: BookingQuery = {};
  protected readonly typed$ = new Subject<string>();
  protected readonly hasFilters = signal(false);
  protected readonly list = loadable(() => this.api.bookings({ ...this.q, size: SIZE }));

  constructor() {
    const sub = this.route.queryParamMap.subscribe((m) => {
      this.q = {
        q: m.get('q') ?? undefined, status: m.get('status') ?? undefined, date: m.get('date') ?? undefined,
        mode: m.get('mode') ?? undefined, city: m.get('city') ?? undefined, emedicId: m.get('emedicId') ?? undefined,
        page: Number(m.get('page') ?? 0),
      };
      this.hasFilters.set(['q', 'status', 'date', 'mode', 'city', 'emedicId'].some((k) => m.has(k)));
      this.list.load();
    });
    const typed = this.typed$.pipe(debounceTime(300)).subscribe((v) => this.set({ q: v.trim() }));
    inject(DestroyRef).onDestroy(() => (sub.unsubscribe(), typed.unsubscribe()));
  }

  protected set(change: Partial<Record<keyof BookingQuery, string | number>>): void {
    const next: Record<string, string | number | null> = { ...this.q, page: 0, ...change };
    for (const k of Object.keys(next)) if (next[k] === '' || next[k] === undefined || (k === 'page' && next[k] === 0)) next[k] = null;
    void this.router.navigate([], { relativeTo: this.route, queryParams: next });
  }

  protected quick(change: Record<string, string>): void {
    this.set({ q: '', mode: '', city: '', emedicId: '', ...change });
  }

  protected clear(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  protected open(code: string): void {
    void this.router.navigate([code], { relativeTo: this.route });
  }

  protected cityName(slug: string): string {
    return this.location.cities.find((c) => c.slug === slug)?.name ?? slug;
  }
}
