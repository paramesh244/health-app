import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LocationService } from '../core/services/location.service';
import { ToastService } from '../core/services/toast.service';
import { UiService } from '../core/services/ui.service';
import { CityLandmark } from '../shared/components/city-landmark';
import { Modal } from '../shared/components/modal';

@Component({
  selector: 'app-location-picker',
  imports: [Modal, CityLandmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [(open)]="ui.locationOpen" eyebrow="Your location" heading="Where should we collect?" size="md">
      <div class="cities">
        @for (c of location.cities; track c.slug) {
          <button type="button" class="city" [class.is-selected]="location.hasChosen() && location.city().slug === c.slug" (click)="choose(c.slug)">
            <app-city-landmark class="art" [city]="c.slug" />
            <b>{{ c.name }}</b>
            <small>{{ c.areas.length }}+ areas</small>
          </button>
        }
      </div>
      <p class="note">More cities coming soon. Home collection available 6 AM – 9 PM, all days.</p>
    </app-modal>
  `,
  styles: `
    /* Landmarks rise above the top edge of their tile */
    .cities { display: grid; grid-template-columns: repeat(3, 1fr); gap: 34px 12px; padding-top: 34px; }
    .city {
      display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 0 8px 14px;
      border-radius: var(--r-md); background: var(--white); border: 1px solid var(--line);
      color: var(--brand-700);
      transition: border-color var(--t-fast), box-shadow var(--t), transform var(--t) var(--ease), color var(--t);
    }
    .art { width: min(112px, 100%); margin: -26px auto 6px; }
    .city:hover { border-color: var(--accent); color: var(--accent-ink); --lm-fill: var(--accent-100); box-shadow: var(--sh-2); transform: translateY(-2px); }
    .city:focus-visible { outline: none; box-shadow: var(--sh-ring); }
    .city.is-selected {
      border-color: var(--accent); color: var(--accent-ink); box-shadow: 0 10px 24px -14px rgb(var(--accent-rgb) / 0.8);
      --lm-fill: var(--accent); --lm-open: var(--surface);
    }
    .city b { font-family: var(--font-display); font-size: 1.12rem; font-weight: 500; color: var(--ink); }
    .city.is-selected b { color: var(--accent-ink); }
    .city small { font-size: 11px; color: var(--muted); }
    .note { margin-top: 18px; font-size: var(--fs-xs); color: var(--muted); text-align: center; }
    @media (max-width: 399px) { .cities { grid-template-columns: repeat(2, 1fr); gap: 32px 10px; } }
  `,
})
export class LocationPicker {
  protected readonly ui = inject(UiService);
  protected readonly location = inject(LocationService);
  private readonly toast = inject(ToastService);

  protected choose(slug: string): void {
    this.location.setCity(slug);
    this.ui.locationOpen.set(false);
    this.toast.show(`Showing availability in ${this.location.city().name}`, 'info');
  }
}
