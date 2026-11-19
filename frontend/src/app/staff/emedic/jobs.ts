import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/components/icon';
import { RelativeDayPipe, Time12Pipe } from '../../shared/pipes/format.pipes';
import { StaffApi } from '../data/staff-api';
import { StaffSession } from '../data/staff-session';
import { StaffBookingView } from '../data/staff.models';
import { StatusBadge } from '../ui/status-badge';
import { loadable } from '../ui/load';
import { today } from '../ui/staff-format';

type Tab = 'open' | 'today' | 'tomorrow';

/** The eMedic's jobs: open ones (assigned, on the way, collected) or a day's schedule. */
@Component({
  selector: 'st-jobs',
  imports: [RouterLink, Icon, RelativeDayPipe, Time12Pipe, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hello">
      <h1>Hi {{ firstName() }}</h1>
      <p>{{ summary() }}</p>
    </div>
    <div class="st-tabs" role="tablist">
      @for (t of tabs; track t.id) {
        <button type="button" class="chip" role="tab" [attr.aria-selected]="tab() === t.id" [attr.aria-pressed]="tab() === t.id" (click)="pick(t.id)">{{ t.label }}</button>
      }
      <button type="button" class="chip refresh" (click)="jobs.load()" aria-label="Refresh"><app-icon name="refresh" [size]="16" /></button>
    </div>
    @if (jobs.error()) { <p class="st-error">{{ jobs.error() }}</p> }
    <div class="list">
      @for (j of jobs.data() ?? []; track j.booking.id) {
        <a class="job" [routerLink]="j.booking.id" [class.done]="j.booking.status === 'report-ready' || j.booking.status === 'cancelled'">
          <span class="when"><b>{{ j.booking.slot.start | time12 }}</b><small>{{ j.booking.slot.date | relDay }}</small></span>
          <span class="what">
            <b>{{ j.customer.name || 'Customer' }}</b>
            <small>{{ place(j) }}</small>
            <small>{{ j.booking.patients.length }} {{ j.booking.patients.length === 1 ? 'person' : 'people' }} · {{ j.booking.lines.length }} {{ j.booking.lines.length === 1 ? 'test' : 'tests' }}
              @if (fasting(j)) { · <span class="fast">{{ fasting(j) }}h fasting</span> }
              @if (!j.booking.payment.paid) { · <span class="cash">collect cash</span> }</small>
          </span>
          <span class="st"><st-status [status]="j.booking.status" /><app-icon name="chevron-right" [size]="18" /></span>
        </a>
      } @empty {
        <div class="st-empty empty">
          @if (jobs.loading()) { Loading… } @else { <b>Nothing here.</b><br />{{ tab() === 'open' ? 'New assignments appear here.' : 'No visits on this day.' }} }
        </div>
      }
    </div>
  `,
  styles: `
    .hello { margin: 4px 0 16px; }
    .hello h1 { font-family: var(--font-display); font-weight: 500; font-size: 1.9rem; color: var(--ink); }
    .hello p { color: var(--muted); font-size: var(--fs-sm); }
    .refresh { margin-left: auto; }
    .list { display: grid; gap: 10px; }
    .job { display: grid; grid-template-columns: 74px 1fr auto; gap: 14px; align-items: center; padding: 14px; border-radius: var(--r-lg);
      background: var(--surface); border: 1px solid var(--line); transition: border-color var(--t-fast), box-shadow var(--t-fast); }
    .job:hover { border-color: var(--brand-400); box-shadow: var(--sh-1); }
    .job.done { opacity: .6; }
    .when { display: flex; flex-direction: column; align-items: center; padding: 8px 4px; border-radius: 14px; background: var(--brand-50); color: var(--brand-700); }
    .when b { font-size: var(--fs-sm); white-space: nowrap; }
    .when small { font-size: 11px; font-weight: 600; }
    .what { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .what b { font-size: var(--fs-md); }
    .what small { font-size: var(--fs-xs); color: var(--text-2); overflow: hidden; text-overflow: ellipsis; }
    .fast { color: var(--warn-ink); font-weight: 700; }
    .cash { color: var(--accent-ink); font-weight: 700; }
    .st { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; color: var(--muted); }
    .st st-status { font-size: 11px; }
    .empty { background: var(--surface); border: 1px dashed var(--line-2); border-radius: var(--r-lg); }
  `,
})
export class EmedicJobs {
  private readonly api = inject(StaffApi);
  private readonly session = inject(StaffSession);
  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'open', label: 'Open jobs' },
    { id: 'today', label: 'Today' },
    { id: 'tomorrow', label: 'Tomorrow' },
  ];
  protected readonly tab = signal<Tab>('open');
  protected readonly jobs = loadable(() => this.api.myJobs(this.tab() === 'open' ? undefined : today(this.tab() === 'today' ? 0 : 1)));
  protected readonly firstName = computed(() => (this.session.staff()?.name ?? '').split(' ')[0]);
  protected readonly summary = computed(() => {
    const n = this.jobs.data()?.length ?? 0;
    if (this.tab() !== 'open') return `${n} ${n === 1 ? 'visit' : 'visits'} ${this.tab()}`;
    return n ? `${n} open ${n === 1 ? 'job' : 'jobs'} — earliest first` : 'No open jobs right now';
  });

  constructor() {
    this.jobs.load();
  }

  protected pick(t: Tab): void {
    this.tab.set(t);
    this.jobs.load();
  }

  protected place(j: StaffBookingView): string {
    const a = j.booking.address;
    return a ? `${a.line1}${a.landmark ? ' · near ' + a.landmark : ''}` : j.booking.centre?.name ?? '';
  }

  protected fasting(j: StaffBookingView): number {
    return Math.max(0, ...j.booking.lines.map((l) => l.fastingHours));
  }
}
