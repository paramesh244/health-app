import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BRAND } from '../../core/config/brand';
import { BookingService } from '../../core/services/booking.service';
import { downloadIcs } from '../../core/utils/calendar';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { InrPipe, RelativeDayPipe, Time12Pipe } from '../../shared/pipes/format.pipes';

@Component({
  selector: 'app-booking-confirmed',
  imports: [RouterLink, Icon, EmptyState, InrPipe, RelativeDayPipe, Time12Pipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page">
      @if (booking(); as b) {
        <div class="wrap">
          <div class="hero">
            <svg class="tick" viewBox="0 0 96 96" aria-hidden="true">
              <circle cx="48" cy="48" r="44" class="ring" />
              <path d="M30 49l12 12 24-26" class="mark" />
            </svg>
            <p class="eyebrow">Booking confirmed</p>
            <h1>You're all set{{ firstName() ? ', ' + firstName() : '' }}!</h1>
            <p class="lede">
              @if (b.mode === 'home') {
                We'll assign an eMedic shortly and notify you on WhatsApp before they arrive.
              } @else {
                Show your booking ID at the centre reception. No queue, no paperwork.
              }
            </p>
            <span class="id">Booking ID <b>{{ b.id }}</b></span>
          </div>

          <div class="card">
            <div class="row">
              <span class="ri"><app-icon name="calendar" [size]="20" /></span>
              <div><small>{{ b.mode === 'home' ? 'Collection slot' : 'Visit slot' }}</small><b>{{ b.slot.date | relDay: true }} · {{ b.slot.start | time12 }} – {{ b.slot.end | time12 }}</b></div>
            </div>
            <div class="row">
              <span class="ri"><app-icon [name]="b.mode === 'home' ? 'home' : 'building'" [size]="20" /></span>
              <div>
                <small>{{ b.mode === 'home' ? 'Address' : 'Centre' }}</small>
                @if (b.address; as a) { <b>{{ a.line1 }}, {{ a.line2 }} {{ a.city }} – {{ a.pincode }}</b> }
                @if (b.centre; as c) { <b>{{ c.name }} · {{ c.address }}</b> }
              </div>
            </div>
            <div class="row">
              <span class="ri"><app-icon name="users" [size]="20" /></span>
              <div><small>Patients</small><b>{{ patientNames() }}</b></div>
            </div>
            <div class="row">
              <span class="ri"><app-icon name="flask" [size]="20" /></span>
              <div>
                <small>Tests</small>
                @for (l of b.lines; track l.itemId) { <b>{{ l.name }} <span class="muted">× {{ l.patientIds.length }}</span></b> }
              </div>
            </div>
            <div class="paid">
              <span>{{ b.payment.paid ? 'Amount paid' : 'Pay at collection' }}</span>
              <strong>{{ b.bill.total | inr }}</strong>
            </div>
          </div>

          @if (fasting()) {
            <div class="prep">
              <app-icon name="moon" [size]="20" />
              <div>
                <b>Before your slot</b>
                <p>Fast for at least {{ fasting() }} hours (water is fine). Avoid alcohol for 24 hours and keep a photo ID handy.</p>
              </div>
            </div>
          }

          <div class="actions">
            <a [routerLink]="['/account/bookings', b.id]" class="btn btn--lg">Track booking <app-icon name="arrow-right" [size]="18" /></a>
            <button type="button" class="btn btn--ghost btn--lg" (click)="addToCalendar()"><app-icon name="calendar" [size]="18" /> Add to calendar</button>
          </div>
          <p class="help">
            Need to change something? <a [href]="brand.whatsappUrl('Booking ' + b.id)" target="_blank" rel="noopener" class="link">Chat on WhatsApp</a> or
            <a routerLink="/" class="link">continue browsing</a>
          </p>
        </div>
      } @else {
        <app-empty-state icon="calendar" heading="Booking not found" text="We couldn't find that booking on this device.">
          <a routerLink="/account/bookings" class="btn">My bookings</a>
        </app-empty-state>
      }
    </div>
  `,
  styles: `
    .wrap { max-width: 640px; margin-inline: auto; }
    .hero { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .tick { width: 96px; height: 96px; margin-bottom: 8px; }
    .ring { fill: var(--success-100); stroke: var(--success); stroke-width: 3; stroke-dasharray: 280; stroke-dashoffset: 280; animation: draw 700ms var(--ease) forwards; }
    .mark { fill: none; stroke: var(--success); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 60; stroke-dashoffset: 60; animation: draw 420ms 520ms var(--ease) forwards; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    h1 { font-size: var(--fs-2xl); }
    .lede { color: var(--text-2); max-width: 44ch; }
    .id { margin-top: 8px; padding: 8px 16px; border-radius: 99px; background: var(--white); border: 1px dashed var(--line-2); font-size: var(--fs-sm); color: var(--muted); }
    .id b { color: var(--ink); letter-spacing: 0.08em; margin-left: 4px; }
    .card { margin-top: 32px; padding: 8px 24px; border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--line); box-shadow: var(--sh-2); }
    .row { display: flex; gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--line); }
    .row > div { display: flex; flex-direction: column; font-size: var(--fs-sm); gap: 2px; }
    .row small { color: var(--muted); font-size: var(--fs-xs); }
    .ri { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--teal-50); color: var(--teal-600); flex: none; }
    .paid { display: flex; justify-content: space-between; align-items: baseline; padding: 18px 0; font-weight: 700; }
    .paid strong { font-family: var(--font-display); font-size: 1.8rem; font-weight: 500; }
    .prep { display: flex; gap: 14px; margin-top: 16px; padding: 16px 20px; border-radius: var(--r-md); background: var(--gold-100); color: var(--highlight-ink); font-size: var(--fs-sm); }
    .actions { display: grid; gap: 12px; margin-top: 28px; }
    @media (min-width: 560px) { .actions { grid-template-columns: 1fr 1fr; } }
    .help { margin-top: 20px; text-align: center; font-size: var(--fs-sm); color: var(--muted); }
  `,
})
export class BookingConfirmed {
  private readonly bookings = inject(BookingService);
  protected readonly brand = inject(BRAND);
  readonly id = input.required<string>();

  protected readonly booking = computed(() => this.bookings.find(this.id()));
  protected readonly firstName = computed(() => this.booking()?.patients[0]?.name.split(' ')[0] ?? '');
  protected readonly patientNames = computed(() => this.booking()?.patients.map((p) => p.name).join(', ') ?? '');
  protected readonly fasting = computed(() => Math.max(0, ...(this.booking()?.lines.map((l) => l.fastingHours) ?? [0])));

  protected addToCalendar(): void {
    const b = this.booking();
    if (b) downloadIcs(b, this.brand.name);
  }
}
