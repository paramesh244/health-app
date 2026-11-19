import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InrPipe } from '../../shared/pipes/format.pipes';
import { STATUS_LABEL } from '../../features/account/status';
import { StaffApi } from '../data/staff-api';
import { StaffSession } from '../data/staff-session';
import { Bar, BarChart } from '../ui/bar-chart';
import { loadable } from '../ui/load';

const DAY = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric' });
const LONG = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

@Component({
  selector: 'st-dashboard',
  imports: [RouterLink, InrPipe, BarChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head">
      <div>
        <h1>Good {{ greeting() }}, {{ firstName() }}</h1>
        <p>{{ todayLabel() }} · what needs attention right now</p>
      </div>
      <div class="st-tabs" role="group" aria-label="Period">
        @for (d of periods; track d) {
          <button type="button" class="chip" [attr.aria-pressed]="days() === d" (click)="setDays(d)">Last {{ d }} days</button>
        }
      </div>
    </div>

    @if (stats.error()) { <p class="st-error">{{ stats.error() }}</p> }
    @if (stats.data(); as s) {
      <section class="st-kpis" aria-label="Today">
        <a class="st-kpi" routerLink="/admin/bookings" [queryParams]="{ date: s.today }"><span>Collections today</span><b>{{ s.todayStats.collections }}</b><small>slots booked for today</small></a>
        <a class="st-kpi" [class.alert]="s.todayStats.unassigned > 0" routerLink="/admin/bookings" [queryParams]="{ status: 'booked' }">
          <span>Waiting for an eMedic</span><b>{{ s.todayStats.unassigned }}</b><small>{{ s.todayStats.unassigned ? 'assign them' : 'all assigned' }}</small></a>
        <a class="st-kpi" routerLink="/admin/bookings" [queryParams]="{ status: 'processing' }"><span>Samples awaiting reports</span><b>{{ s.todayStats.awaitingReports }}</b><small>collected or processing</small></a>
        <div class="st-kpi"><span>Booked today</span><b>{{ s.todayStats.booked }}</b><small>new bookings placed</small></div>
      </section>

      <div class="st-cols">
        <section class="st-panel">
          <h2>Bookings per day <small>{{ s.window.bookings }} in {{ s.days }} days · {{ s.window.revenue | inr }} revenue</small></h2>
          <st-bar-chart [bars]="bars()" unit="bookings" [label]="'Bookings per day, last ' + s.days + ' days'" />
          <dl class="st-dl totals">
            <div><dt>Revenue</dt><dd>{{ s.window.revenue | inr }}</dd></div>
            <div><dt>Paid so far</dt><dd>{{ s.window.paidRevenue | inr }}</dd></div>
            <div><dt>Cancelled</dt><dd>{{ s.window.cancelled }}</dd></div>
          </dl>
        </section>

        <div>
          <section class="st-panel">
            <h2>Active bookings <small>by status</small></h2>
            @for (a of active(); track a.status) {
              <a class="status-row" routerLink="/admin/bookings" [queryParams]="{ status: a.status }">
                <span class="lbl">{{ a.label }}</span>
                <span class="track"><i [style.width.%]="a.pct"></i></span>
                <b>{{ a.count }}</b>
              </a>
            } @empty { <p class="st-empty">No active bookings.</p> }
          </section>

          <section class="st-panel">
            <h2>Top tests <small>last {{ s.days }} days</small></h2>
            @for (t of s.topItems; track t.itemId; let i = $index) {
              <div class="top"><span class="rank">{{ i + 1 }}</span><span class="nm">{{ t.name }}</span><span class="n">{{ t.booked }}×</span><span class="rev">{{ t.revenue | inr }}</span></div>
            } @empty { <p class="st-empty">No bookings yet in this period.</p> }
          </section>
        </div>
      </div>
    } @else if (stats.loading()) {
      <div class="st-kpis">@for (i of [1, 2, 3, 4]; track i) { <div class="skeleton" style="height: 104px; border-radius: 24px"></div> }</div>
      <div class="skeleton st-skel"></div>
    }
  `,
  styles: `
    .totals { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--line); }
    .status-row { display: grid; grid-template-columns: 130px 1fr 40px; align-items: center; gap: 12px; padding: 8px 6px; border-radius: 10px; font-size: var(--fs-sm); }
    .status-row:hover { background: var(--tint); }
    .status-row .lbl { color: var(--text-2); font-weight: 600; }
    .status-row .track { height: 8px; border-radius: 99px; background: var(--canvas-2); overflow: hidden; }
    .status-row i { display: block; height: 100%; border-radius: 99px; background: var(--brand-600); min-width: 4px; }
    .status-row b { text-align: right; font-variant-numeric: tabular-nums; }
    .top { display: grid; grid-template-columns: 24px 1fr auto auto; gap: 10px; align-items: center; padding: 9px 0; border-top: 1px solid var(--line); font-size: var(--fs-sm); }
    .top:first-of-type { border-top: 0; }
    .rank { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--canvas-2); font-size: 11px; font-weight: 700; color: var(--muted); }
    .nm { font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .n { color: var(--muted); font-variant-numeric: tabular-nums; }
    .rev { font-weight: 700; font-variant-numeric: tabular-nums; min-width: 72px; text-align: right; }
  `,
})
export class Dashboard {
  private readonly api = inject(StaffApi);
  private readonly session = inject(StaffSession);
  protected readonly periods = [7, 30];
  protected readonly days = signal(7);
  protected readonly stats = loadable(() => this.api.stats(this.days()));

  protected readonly firstName = computed(() => (this.session.staff()?.name ?? '').split(' ')[0]);
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  });
  protected readonly todayLabel = computed(() => LONG.format(new Date()));

  protected readonly bars = computed<Bar[]>(() =>
    (this.stats.data()?.byDay ?? []).map((d) => {
      const date = new Date(d.date + 'T00:00:00');
      return { label: LONG.format(date), tick: DAY.format(date), value: d.bookings, detail: `${INR.format(d.revenue)} revenue` };
    }),
  );

  protected readonly active = computed(() => {
    const rows = this.stats.data()?.active ?? [];
    const max = Math.max(1, ...rows.map((r) => r.count));
    return rows.map((r) => ({ ...r, label: STATUS_LABEL[r.status]?.label ?? r.status, pct: (r.count / max) * 100 }));
  });

  constructor() {
    this.stats.load();
  }

  protected setDays(d: number): void {
    this.days.set(d);
    this.stats.load();
  }
}
