import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../core/services/http/api';
import { LocationService } from '../../core/services/location.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { Time12Pipe } from '../../shared/pipes/format.pipes';
import { StaffApi } from '../data/staff-api';
import { Blackout, SlotTemplate } from '../data/staff.models';
import { loadable } from '../ui/load';
import { today } from '../ui/staff-format';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Collection slots: places taken per day, the slot templates customers book from, and blackout days. */
@Component({
  selector: 'st-slots',
  imports: [FormsModule, DatePipe, Time12Pipe, Icon, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head"><div><h1>Slots</h1><p>When customers can book, how many per slot, and days with no collections.</p></div></div>

    <section class="st-panel">
      <h2>Places taken <input class="input day" type="date" [ngModel]="day()" (ngModelChange)="pickDay($event)" aria-label="Day" /></h2>
      @if (usage.error()) { <p class="st-error">{{ usage.error() }}</p> }
      <div class="usage">
        @for (u of usage.data() ?? []; track u.key) {
          <div class="u" [class.full]="u.capacity > 0 && u.booked >= u.capacity">
            <span class="t">{{ u.start | time12 }}<small>{{ u.key === 'express' ? 'Express' : u.mode === 'home' ? 'Home' : 'Lab' }}{{ u.city ? ' · ' + cityName(u.city) : '' }}</small></span>
            <span class="track"><i [style.width.%]="u.capacity ? (u.booked / u.capacity) * 100 : 0"></i></span>
            <b>{{ u.booked }}/{{ u.capacity }}</b>
          </div>
        } @empty { <p class="st-empty">{{ usage.loading() ? 'Loading…' : 'No slots that day.' }}</p> }
      </div>
    </section>

    <section class="st-panel">
      <h2>Slot templates <button type="button" class="btn btn--sm" (click)="editTemplate(null)"><app-icon name="plus" [size]="16" /> Add slot</button></h2>
      <div class="st-table-wrap">
        <table class="st-table">
          <thead><tr><th>Slot</th><th>Mode</th><th>City</th><th>Days</th><th class="num">Capacity</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (t of templates.data() ?? []; track t.id) {
              <tr [class.st-off]="!t.active">
                <td class="nowrap"><b>{{ t.start | time12 }} – {{ t.end | time12 }}</b><span class="st-sub st-mono">{{ t.id }}</span></td>
                <td>{{ t.mode === 'home' ? 'Home' : 'Lab' }}</td>
                <td>{{ t.city ? cityName(t.city) : 'All cities' }}</td>
                <td>{{ dayList(t.weekdays) }}</td>
                <td class="num">{{ t.capacity }}</td>
                <td><span class="st-pill" [class.on]="t.active" [class.off]="!t.active">{{ t.active ? 'Offered' : 'Off' }}</span></td>
                <td><div class="st-row-actions"><button type="button" class="btn btn--ghost btn--sm" (click)="editTemplate(t)">Edit</button></div></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>

    <section class="st-panel">
      <h2>Blackout days <small>no collections — existing bookings that day are kept, contact those customers</small></h2>
      <form class="st-filters" (ngSubmit)="addBlackout()">
        <input class="input" type="date" name="date" [(ngModel)]="bo.date" required [min]="todayIso" aria-label="Date" />
        <select class="select" name="mode" [(ngModel)]="bo.mode" aria-label="Mode"><option [ngValue]="null">Home & lab</option><option value="home">Home only</option><option value="lab">Lab only</option></select>
        <select class="select" name="city" [(ngModel)]="bo.city" aria-label="City"><option [ngValue]="null">All cities</option>
          @for (c of location.cities; track c.slug) { <option [ngValue]="c.slug">{{ c.name }}</option> }</select>
        <input class="input grow" name="reason" [(ngModel)]="bo.reason" placeholder="Reason, e.g. Diwali" required maxlength="200" aria-label="Reason" />
        <button type="submit" class="btn btn--sm" [disabled]="!bo.date || !bo.reason">Add</button>
      </form>
      @for (b of blackouts.data() ?? []; track b.id) {
        <div class="bo">
          <span class="d">{{ b.date | date: 'EEE d MMM y' }}</span>
          <span class="grow">{{ b.reason }}<span class="st-sub">{{ b.mode ? (b.mode === 'home' ? 'Home visits' : 'Lab visits') : 'Home & lab' }} · {{ b.city ? cityName(b.city) : 'all cities' }}</span></span>
          <button type="button" class="btn btn--ghost btn--sm" (click)="removeBlackout(b)" [attr.aria-label]="'Remove blackout on ' + b.date"><app-icon name="trash" [size]="16" /></button>
        </div>
      } @empty { <p class="st-empty">No upcoming blackout days.</p> }
    </section>

    <app-modal [(open)]="open" [heading]="creating ? 'Add a slot' : 'Edit slot'" eyebrow="Slot template">
      <form (ngSubmit)="saveTemplate()">
        <div class="st-form">
          <div><label class="st-label" for="sl-id">Id</label><input id="sl-id" class="input st-mono" name="id" [(ngModel)]="t.id" [disabled]="!creating" required placeholder="home-2100" />
            <p class="st-hint">Part of the slot id customers book; can't change later.</p></div>
          <div><label class="st-label" for="sl-mode">Mode</label><select id="sl-mode" class="select" name="mode" [(ngModel)]="t.mode"><option value="home">Home visit</option><option value="lab">Lab visit</option></select></div>
          <div><label class="st-label" for="sl-start">Starts</label><input id="sl-start" class="input" type="time" name="start" [(ngModel)]="t.start" required /></div>
          <div><label class="st-label" for="sl-end">Ends</label><input id="sl-end" class="input" type="time" name="end" [(ngModel)]="t.end" required /></div>
          <div><label class="st-label" for="sl-cap">Capacity</label><input id="sl-cap" class="input" type="number" min="0" name="capacity" [(ngModel)]="t.capacity" required />
            <p class="st-hint">Bookings per slot per day. Lowering it never cancels bookings.</p></div>
          <div><label class="st-label" for="sl-city">City</label><select id="sl-city" class="select" name="city" [(ngModel)]="t.city"><option [ngValue]="null">All cities</option>
            @for (c of location.cities; track c.slug) { <option [ngValue]="c.slug">{{ c.name }}</option> }</select></div>
          <div class="span"><span class="st-label">Days</span>
            <div class="st-days">@for (d of days; track d; let i = $index) {
              <label><input type="checkbox" [checked]="hasDay(i)" (change)="toggleDay(i)" />{{ d.charAt(0) }}<span class="visually-hidden">{{ d }}</span></label>
            }</div></div>
          <label class="st-check span"><input type="checkbox" name="active" [(ngModel)]="t.active" /> Offered to customers</label>
        </div>
        <div class="st-foot">
          <button type="button" class="btn btn--ghost" (click)="open.set(false)">Cancel</button>
          <button type="submit" class="btn" [disabled]="busy() || !t.weekdays">{{ busy() ? 'Saving…' : 'Save slot' }}</button>
        </div>
      </form>
    </app-modal>
  `,
  styles: `
    h2 .day { width: auto; height: 38px; font-weight: 500; }
    .usage { display: grid; gap: 4px 24px; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
    .u { display: grid; grid-template-columns: 110px 1fr 48px; gap: 12px; align-items: center; padding: 6px 0; font-size: var(--fs-sm); }
    .u .t { display: flex; flex-direction: column; font-weight: 600; }
    .u small { font-weight: 500; color: var(--muted); font-size: 11px; }
    .u .track { height: 8px; border-radius: 99px; background: var(--canvas-2); overflow: hidden; }
    .u i { display: block; height: 100%; background: var(--brand-600); border-radius: 99px; }
    .u.full i { background: var(--accent); }
    .u b { text-align: right; font-variant-numeric: tabular-nums; }
    .bo { display: flex; align-items: center; gap: 14px; padding: 10px 0; border-top: 1px solid var(--line); font-size: var(--fs-sm); }
    .bo .d { font-weight: 700; min-width: 130px; }
    .grow { flex: 1; }
  `,
})
export class AdminSlots {
  private readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  protected readonly location = inject(LocationService);
  protected readonly days = DAYS;
  protected readonly todayIso = today();
  protected readonly day = signal(today());
  protected readonly usage = loadable(() => this.api.slotUsage(this.day()));
  protected readonly templates = loadable(() => this.api.slotTemplates());
  protected readonly blackouts = loadable(() => this.api.blackouts());
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected creating = true;
  protected t: SlotTemplate = this.blankTemplate();
  protected bo: Omit<Blackout, 'id'> = { date: '', mode: null, city: null, reason: '' };
  private readonly cityNames = computed(() => new Map(this.location.cities.map((c) => [c.slug, c.name])));

  constructor() {
    this.usage.load();
    this.templates.load();
    this.blackouts.load();
  }

  protected cityName(slug: string): string {
    return this.cityNames().get(slug) ?? slug;
  }

  protected dayList(mask: number): string {
    if (mask === 127) return 'Every day';
    if (mask === 31) return 'Mon–Fri';
    return DAYS.filter((_, i) => mask & (1 << i)).join(', ');
  }

  protected pickDay(d: string): void {
    if (!d) return;
    this.day.set(d);
    this.usage.load();
  }

  protected editTemplate(t: SlotTemplate | null): void {
    this.creating = !t;
    this.t = t ? { ...t, city: t.city ?? null } : this.blankTemplate();
    this.open.set(true);
  }

  protected hasDay(i: number): boolean {
    return (this.t.weekdays & (1 << i)) !== 0;
  }

  protected toggleDay(i: number): void {
    this.t = { ...this.t, weekdays: this.t.weekdays ^ (1 << i) };
  }

  protected saveTemplate(): void {
    this.busy.set(true);
    this.api.saveSlotTemplate({ ...this.t, start: this.t.start.slice(0, 5), end: this.t.end.slice(0, 5) }, this.creating).subscribe({
      next: () => {
        this.busy.set(false);
        this.open.set(false);
        this.toast.show('Slot saved');
        this.templates.load();
        this.usage.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 6000);
      },
    });
  }

  protected addBlackout(): void {
    this.api.addBlackout(this.bo).subscribe({
      next: () => {
        this.toast.show('Blackout day added');
        this.bo = { date: '', mode: null, city: null, reason: '' };
        this.blackouts.load();
        this.usage.load();
      },
      error: (e) => this.toast.show(apiErrorMessage(e), 'error', undefined, 6000),
    });
  }

  protected removeBlackout(b: Blackout): void {
    if (!confirm(`Remove the blackout on ${b.date}? Customers can book that day again.`)) return;
    this.api.removeBlackout(b.id).subscribe({
      next: () => {
        this.toast.show('Blackout removed', 'info');
        this.blackouts.load();
        this.usage.load();
      },
      error: (e) => this.toast.show(apiErrorMessage(e), 'error'),
    });
  }

  private blankTemplate(): SlotTemplate {
    return { id: '', mode: 'home', city: null, weekdays: 127, start: '07:00', end: '08:00', capacity: 5, active: true };
  }
}
