import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, signal } from '@angular/core';
import { CollectionMode, Slot } from '../../core/models/booking.model';
import { SlotDay, SlotService } from '../../core/services/slot.service';
import { fromIsoDate } from '../../core/utils/id';
import { Time12Pipe } from '../pipes/format.pipes';
import { Icon } from './icon';

const PERIODS: { key: Slot['period']; icon: string; hint: string }[] = [
  { key: 'Morning', icon: 'sunrise', hint: 'Best for fasting tests' },
  { key: 'Afternoon', icon: 'sun', hint: '' },
  { key: 'Evening', icon: 'moon', hint: '' },
];

@Component({
  selector: 'app-slot-picker',
  imports: [Icon, Time12Pipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (fastingHours() > 0) {
      <div class="fast">
        <app-icon name="moon" [size]="18" />
        <p>Your tests need <b>at least {{ fastingHours() }} hours of fasting</b>. We recommend an early morning slot.</p>
      </div>
    }

    <div class="days" role="tablist" aria-label="Choose a date">
      @for (d of days(); track d.date; let i = $index) {
        <button
          type="button"
          role="tab"
          class="day"
          [attr.aria-selected]="d.date === activeDate()"
          [disabled]="freeCount(d) === 0"
          (click)="activeDate.set(d.date)"
        >
          <span class="dow">{{ i === 0 ? 'Today' : i === 1 ? 'Tmrw' : label(d.date, 'weekday') }}</span>
          <span class="dnum">{{ label(d.date, 'day') }}</span>
          <span class="mon">{{ label(d.date, 'month') }}</span>
        </button>
      } @empty {
        @for (i of [1, 2, 3, 4, 5, 6, 7]; track i) {
          <div class="day skeleton" style="height: 84px"></div>
        }
      }
    </div>

    @if (express(); as ex) {
      <button type="button" class="express" [class.is-selected]="value()?.id === ex.id" (click)="value.set(ex)">
        <span class="bolt"><app-icon name="bolt" [size]="20" /></span>
        <span class="ex-text">
          <b>Express collection — within 60 mins</b>
          <small>eMedic arrives by {{ ex.end | time12 }} · no extra charge today</small>
        </span>
        <span class="radio-dot"></span>
      </button>
    }

    @for (p of periods; track p.key) {
      @if (byPeriod()[p.key]?.length) {
        <section class="period">
          <h4><app-icon [name]="p.icon" [size]="18" /> {{ p.key }} @if (p.hint && fastingHours()) { <span class="badge">{{ p.hint }}</span> }</h4>
          <div class="slots">
            @for (s of byPeriod()[p.key]; track s.id) {
              <button
                type="button"
                class="slot"
                [class.is-selected]="value()?.id === s.id"
                [disabled]="s.available === 0"
                [attr.aria-pressed]="value()?.id === s.id"
                (click)="value.set(s)"
              >
                {{ s.start | time12 }}
                @if (s.available === 0) {
                  <small>Full</small>
                } @else if (s.available <= 2) {
                  <small class="few">{{ s.available }} left</small>
                }
              </button>
            }
          </div>
        </section>
      }
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 20px; }
    .fast { display: flex; gap: 12px; align-items: center; padding: 12px 16px; border-radius: var(--r-md); background: var(--gold-100); color: var(--highlight-ink); font-size: var(--fs-sm); }
    .days { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(68px, 1fr); gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 2px; }
    .days::-webkit-scrollbar { display: none; }
    .day {
      display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 6px;
      border-radius: var(--r-md); border: 1.5px solid var(--line); background: var(--white);
      transition: all var(--t-fast) var(--ease);
    }
    .day:hover:not(:disabled) { border-color: var(--teal-400); }
    .day[aria-selected='true'] { background: var(--ink); border-color: var(--ink); color: var(--ivory); }
    .day:disabled { opacity: 0.4; cursor: not-allowed; }
    .dow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.75; }
    .dnum { font-family: var(--font-display); font-size: 1.5rem; line-height: 1.1; }
    .mon { font-size: 11px; opacity: 0.75; }
    .express {
      display: flex; align-items: center; gap: 14px; text-align: left; padding: 14px 16px;
      border-radius: var(--r-md); border: 1.5px dashed var(--coral); background: linear-gradient(100deg, var(--coral-100), var(--white));
      transition: all var(--t-fast);
    }
    .express.is-selected { border-style: solid; box-shadow: 0 0 0 1px var(--coral); }
    .express.is-selected .radio-dot { border-color: var(--coral); }
    .express.is-selected .radio-dot::after { background: var(--coral); }
    .bolt { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--coral); color: var(--on-accent); flex: none; }
    .ex-text { flex: 1; display: flex; flex-direction: column; }
    .ex-text small { color: var(--muted); }
    .period h4 { font-family: var(--font-sans); font-size: var(--fs-sm); font-weight: 700; display: flex; align-items: center; gap: 8px; margin-bottom: 10px; color: var(--text-2); }
    .period h4 app-icon { color: var(--teal-600); }
    .slots { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; }
    .slot {
      display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 10px 6px;
      border-radius: var(--r-sm); border: 1.5px solid var(--line); background: var(--white);
      font-weight: 600; font-size: var(--fs-sm); transition: all var(--t-fast);
    }
    .slot:hover:not(:disabled) { border-color: var(--teal-400); }
    .slot.is-selected { background: var(--teal-600); border-color: var(--teal-600); color: var(--white); }
    .slot:disabled { background: var(--ivory-2); color: var(--faint); text-decoration: line-through; cursor: not-allowed; }
    .slot small { font-size: 10px; font-weight: 600; text-decoration: none; }
    .slot small.few { color: var(--coral-600); }
    .slot.is-selected small.few { color: var(--white); }
  `,
})
export class SlotPicker {
  private readonly slotService = inject(SlotService);
  readonly mode = input<CollectionMode>('home');
  readonly fastingHours = input(0);
  readonly value = model<Slot | null>(null);

  protected readonly periods = PERIODS;
  protected readonly days = signal<SlotDay[]>([]);
  protected readonly activeDate = signal<string>('');

  protected readonly activeDay = computed(() => this.days().find((d) => d.date === this.activeDate()));
  protected readonly express = computed(() => this.activeDay()?.slots.find((s) => s.express));
  protected readonly byPeriod = computed(() => {
    const groups: Partial<Record<Slot['period'], Slot[]>> = {};
    for (const s of this.activeDay()?.slots ?? []) {
      if (s.express) continue;
      (groups[s.period] ??= []).push(s);
    }
    return groups;
  });

  constructor() {
    effect((onCleanup) => {
      const sub = this.slotService.getDays(this.mode()).subscribe((days) => {
        this.days.set(days);
        const current = this.value()?.date;
        const first = days.find((d) => this.freeCount(d) > 0);
        this.activeDate.set(current && days.some((d) => d.date === current) ? current : (first?.date ?? days[0]?.date));
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  protected freeCount(d: SlotDay): number {
    return d.slots.filter((s) => s.available > 0).length;
  }

  protected label(iso: string, part: 'weekday' | 'day' | 'month'): string {
    const d = fromIsoDate(iso);
    if (part === 'day') return String(d.getDate());
    return d.toLocaleDateString('en-IN', part === 'weekday' ? { weekday: 'short' } : { month: 'short' });
  }
}
