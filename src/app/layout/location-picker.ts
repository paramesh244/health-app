import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LocationService, Serviceability } from '../core/services/location.service';
import { ToastService } from '../core/services/toast.service';
import { UiService } from '../core/services/ui.service';
import { Icon } from '../shared/components/icon';
import { Modal } from '../shared/components/modal';

@Component({
  selector: 'app-location-picker',
  imports: [Modal, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [(open)]="ui.locationOpen" eyebrow="Your location" heading="Where should we collect?" size="md">
      <form class="pin" (submit)="$event.preventDefault(); check(pin.value)">
        <app-icon name="navigation" [size]="18" />
        <input #pin class="input" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit pincode" aria-label="Pincode" />
        <button class="btn btn--teal btn--sm" type="submit" [disabled]="checking()">{{ checking() ? 'Checking…' : 'Check' }}</button>
      </form>
      @if (result(); as r) {
        <p class="res" [class.ok]="r.serviceable" role="status">
          <app-icon [name]="r.serviceable ? 'check-circle' : 'alert'" [size]="18" /> {{ r.message }}
        </p>
      }

      <p class="or"><span>or choose your city</span></p>

      <div class="cities">
        @for (c of location.cities; track c.slug) {
          <button type="button" class="city" [class.is-selected]="location.hasChosen() && location.city().slug === c.slug" (click)="choose(c.slug)">
            <span class="glyph">{{ c.name.slice(0, 2) }}</span>
            <b>{{ c.name }}</b>
            <small>{{ c.areas.length }}+ areas</small>
          </button>
        }
      </div>
      <p class="note">More cities coming soon. Home collection available 6 AM – 9 PM, all days.</p>
    </app-modal>
  `,
  styles: `
    .pin { display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 16px; border-radius: var(--r-pill); background: var(--white); border: 1.5px solid var(--line-2); }
    .pin:focus-within { border-color: var(--teal-600); box-shadow: var(--sh-ring); }
    .pin app-icon { color: var(--teal-600); }
    .pin .input { border: 0; min-height: 40px; padding: 0; box-shadow: none; background: transparent; }
    .res { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: var(--fs-sm); font-weight: 600; color: var(--danger); }
    .res.ok { color: var(--success); }
    .or { display: flex; align-items: center; gap: 12px; margin: 24px 0 16px; font-size: var(--fs-xs); color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; }
    .or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--line); }
    .cities { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .city {
      display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px 8px;
      border-radius: var(--r-md); background: var(--white); border: 1.5px solid var(--line); transition: all var(--t-fast);
    }
    .city:hover { border-color: var(--teal-400); transform: translateY(-2px); }
    .city.is-selected { border-color: var(--teal-600); background: var(--teal-50); }
    .glyph { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; font-family: var(--font-display); font-size: 1.1rem; background: var(--sand); color: var(--ink); }
    .city.is-selected .glyph { background: var(--teal-600); color: var(--white); }
    .city b { font-size: var(--fs-sm); }
    .city small { font-size: 11px; color: var(--muted); }
    .note { margin-top: 18px; font-size: var(--fs-xs); color: var(--muted); text-align: center; }
    @media (max-width: 399px) { .cities { grid-template-columns: repeat(2, 1fr); } }
  `,
})
export class LocationPicker {
  protected readonly ui = inject(UiService);
  protected readonly location = inject(LocationService);
  private readonly toast = inject(ToastService);
  protected readonly checking = signal(false);
  protected readonly result = signal<Serviceability | null>(null);

  protected check(pin: string): void {
    this.checking.set(true);
    this.location.checkPincode(pin.trim()).subscribe((r) => {
      this.checking.set(false);
      this.result.set(r);
      if (r.serviceable && r.city) {
        this.location.setCity(r.city.slug);
        setTimeout(() => this.ui.locationOpen.set(false), 900);
      }
    });
  }

  protected choose(slug: string): void {
    this.location.setCity(slug);
    this.ui.locationOpen.set(false);
    this.result.set(null);
    this.toast.show(`Showing availability in ${this.location.city().name}`, 'info');
  }
}
