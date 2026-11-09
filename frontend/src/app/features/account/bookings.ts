import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingService, isActive } from '../../core/services/booking.service';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { InrPipe, RelativeDayPipe, Time12Pipe } from '../../shared/pipes/format.pipes';
import { STATUS_LABEL } from './status';

type Tab = 'upcoming' | 'completed' | 'cancelled';

@Component({
  selector: 'app-bookings',
  imports: [RouterLink, Icon, EmptyState, InrPipe, RelativeDayPipe, Time12Pipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head">
      <h2>Bookings</h2>
      <a routerLink="/packages" class="btn btn--sm btn--coral"><app-icon name="plus" [size]="16" /> New booking</a>
    </div>
    <div class="tabs" role="tablist">
      @for (t of tabs; track t.key) {
        <button type="button" role="tab" class="chip" [attr.aria-selected]="tab() === t.key" (click)="tab.set(t.key)">
          {{ t.label }} <span class="n">{{ counts()[t.key] }}</span>
        </button>
      }
    </div>

    <div class="list">
      @for (b of filtered(); track b.id) {
        <a class="bk" [routerLink]="[b.id]">
          <div class="bk-top">
            <span [class]="status[b.status].tone">{{ status[b.status].label }}</span>
            <span class="bid">#{{ b.id }}</span>
          </div>
          <div class="bk-main">
            <div class="date">
              <span class="d">{{ day(b.slot.date) }}</span>
              <span class="m">{{ month(b.slot.date) }}</span>
            </div>
            <div class="info">
              <b>{{ b.lines[0].name }}@if (b.lines.length > 1) { <span class="muted"> +{{ b.lines.length - 1 }} more</span> }</b>
              <p>
                <span><app-icon name="clock" [size]="14" /> {{ b.slot.date | relDay }} · {{ b.slot.start | time12 }}</span>
                <span><app-icon [name]="b.mode === 'home' ? 'home' : 'building'" [size]="14" /> {{ b.mode === 'home' ? 'Home collection' : b.centre?.name }}</span>
              </p>
              <div class="pts">
                @for (p of b.patients; track p.id) { <span class="pav" [title]="p.name">{{ p.name.charAt(0) }}</span> }
                <small>{{ b.patients.length }} {{ b.patients.length === 1 ? 'patient' : 'patients' }}</small>
              </div>
            </div>
            <div class="amt">
              <strong>{{ b.bill.total | inr }}</strong>
              <span class="go">Details <app-icon name="chevron-right" [size]="16" /></span>
            </div>
          </div>
        </a>
      } @empty {
        <app-empty-state icon="calendar" [heading]="tab() === 'upcoming' ? 'No upcoming bookings' : 'Nothing here yet'" text="Book a checkup or test and track it here in real time.">
          <a routerLink="/packages" class="btn">Book a checkup</a>
        </app-empty-state>
      }
    </div>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    h2 { font-size: var(--fs-xl); }
    .tabs { display: flex; gap: 8px; margin-bottom: 20px; overflow-x: auto; }
    .n { font-size: 11px; padding: 1px 7px; border-radius: 99px; background: rgb(0 0 0 / 0.08); }
    .list { display: grid; gap: 12px; }
    .bk { display: block; padding: 20px; border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--line); transition: all var(--t) var(--ease); }
    .bk:hover { border-color: var(--teal-200); box-shadow: var(--sh-2); transform: translateY(-2px); }
    .bk-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .bid { font-size: var(--fs-xs); color: var(--muted); letter-spacing: 0.06em; font-weight: 600; }
    .bk-main { display: grid; grid-template-columns: auto 1fr auto; gap: 16px; align-items: center; }
    .date { width: 60px; padding: 8px 0; border-radius: var(--r-md); background: var(--ivory); border: 1px solid var(--line); display: flex; flex-direction: column; align-items: center; line-height: 1.1; }
    .d { font-family: var(--font-display); font-size: 1.6rem; color: var(--ink); }
    .m { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); font-weight: 700; }
    .info { min-width: 0; }
    .info p { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 4px; font-size: var(--fs-xs); color: var(--muted); }
    .info p span { display: inline-flex; align-items: center; gap: 4px; }
    .pts { display: flex; align-items: center; margin-top: 10px; }
    .pav { width: 26px; height: 26px; border-radius: 50%; margin-right: -6px; border: 2px solid var(--white); background: var(--teal-100); color: var(--teal-700); font-size: 11px; font-weight: 700; display: grid; place-items: center; }
    .pts small { margin-left: 14px; font-size: var(--fs-xs); color: var(--muted); }
    .amt { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    .amt strong { font-size: var(--fs-md); }
    .go { display: inline-flex; align-items: center; font-size: var(--fs-xs); font-weight: 700; color: var(--teal-600); }
    @media (max-width: 559px) { .bk-main { grid-template-columns: auto 1fr; } .amt { grid-column: 1 / -1; flex-direction: row; justify-content: space-between; padding-top: 12px; border-top: 1px dashed var(--line-2); } }
  `,
})
export class Bookings {
  private readonly bookings = inject(BookingService);
  protected readonly status = STATUS_LABEL;
  protected readonly tab = signal<Tab>('upcoming');
  protected readonly tabs: { key: Tab; label: string }[] = [
    { key: 'upcoming', label: 'Active' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  private readonly groups = computed(() => {
    const all = this.bookings.sorted();
    return {
      upcoming: all.filter(isActive),
      completed: all.filter((b) => b.status === 'report-ready'),
      cancelled: all.filter((b) => b.status === 'cancelled'),
    };
  });
  protected readonly filtered = computed(() => this.groups()[this.tab()]);
  protected readonly counts = computed(() => ({
    upcoming: this.groups().upcoming.length,
    completed: this.groups().completed.length,
    cancelled: this.groups().cancelled.length,
  }));

  protected day(iso: string): string {
    return String(Number(iso.slice(8, 10)));
  }

  protected month(iso: string): string {
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short' });
  }
}
