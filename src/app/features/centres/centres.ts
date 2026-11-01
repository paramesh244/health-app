import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LocationService } from '../../core/services/location.service';
import { Icon } from '../../shared/components/icon';
import { Rating } from '../../shared/components/rating';

@Component({
  selector: 'app-centres',
  imports: [RouterLink, Icon, Rating],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="head">
      <div class="container">
        <p class="eyebrow">Collection centres</p>
        <h1 class="page-title">Walk in, <span class="serif-italic">walk out in minutes.</span></h1>
        <p class="page-sub">Calm, clinic-grade centres open from 6:30 AM for fasting tests. Book a slot to skip the queue, or just walk in.</p>
        <div class="tabs" role="tablist">
          @for (c of location.cities; track c.slug) {
            <button type="button" role="tab" class="chip" [attr.aria-selected]="active() === c.slug" (click)="pick(c.slug)">
              {{ c.name }} <span class="n">{{ location.centresIn(c.slug).length }}</span>
            </button>
          }
        </div>
      </div>
    </section>

    <div class="container body">
      <div class="list">
        <div class="search">
          <app-icon name="search" [size]="18" />
          <input placeholder="Search by area" [value]="q()" (input)="q.set($any($event.target).value)" aria-label="Search centres by area" />
        </div>
        @for (c of centres(); track c.id) {
          <article class="centre" [class.on]="selected() === c.id" (mouseenter)="selected.set(c.id)">
            <div class="c-top">
              <h3>{{ c.name }}</h3>
              <span class="badge badge--neutral">{{ c.distanceKm }} km</span>
            </div>
            <p class="addr"><app-icon name="pin" [size]="16" /> {{ c.address }}</p>
            <p class="addr"><app-icon name="clock" [size]="16" /> {{ c.timings }}</p>
            <p class="rate"><app-rating [value]="c.rating" /> {{ c.rating.toFixed(1) }}</p>
            <div class="fac">
              @for (f of c.facilities; track f) { <span class="badge">{{ f }}</span> }
            </div>
            <div class="c-acts">
              <a class="btn btn--sm" routerLink="/packages">Book a visit</a>
              <a class="btn btn--ghost btn--sm" [href]="'https://maps.google.com/?q=' + encode(c.address)" target="_blank" rel="noopener"><app-icon name="navigation" [size]="14" /> Directions</a>
              <a class="btn btn--ghost btn--sm btn--icon" [href]="'tel:' + c.phone" [attr.aria-label]="'Call ' + c.name"><app-icon name="phone" [size]="16" /></a>
            </div>
          </article>
        } @empty {
          <p class="muted none">No centres match “{{ q() }}”. We also offer home collection across {{ cityName() }}.</p>
        }
      </div>

      <aside class="map" aria-hidden="true">
        <div class="map-in">
          <span class="city">{{ cityName() }}</span>
          @for (c of centres(); track c.id; let i = $index) {
            <span class="pin" [class.on]="selected() === c.id" [style.left.%]="18 + ((i * 37) % 64)" [style.top.%]="16 + ((i * 29) % 62)">
              <app-icon name="pin" [size]="16" />
              <em>{{ c.area }}</em>
            </span>
          }
        </div>
      </aside>
    </div>
  `,
  styles: `
    .head { padding: 32px 0 0; background: linear-gradient(180deg, var(--sand), var(--ivory)); }
    .tabs { display: flex; gap: 8px; overflow-x: auto; padding: 24px 0 20px; scrollbar-width: none; }
    .n { font-size: 11px; padding: 1px 7px; border-radius: 99px; background: rgb(0 0 0 / 0.08); }
    .body { display: grid; gap: 24px; padding-top: 16px; padding-bottom: var(--section-y); }
    @media (min-width: 1024px) { .body { grid-template-columns: 1fr 1fr; align-items: start; } }
    .list { display: grid; gap: 12px; }
    .search { display: flex; align-items: center; gap: 10px; padding: 0 16px; height: 48px; border-radius: var(--r-pill); background: var(--white); border: 1.5px solid var(--line); }
    .search:focus-within { border-color: var(--teal-600); box-shadow: var(--sh-ring); }
    .search input { flex: 1; border: 0; outline: 0; background: none; }
    .centre { padding: 20px; border-radius: var(--r-lg); background: var(--white); border: 1.5px solid var(--line); transition: all var(--t) var(--ease); }
    .centre.on { border-color: var(--teal-600); box-shadow: var(--sh-2); }
    .c-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; }
    h3 { font-size: var(--fs-lg); }
    .addr { display: flex; gap: 8px; align-items: flex-start; font-size: var(--fs-sm); color: var(--text-2); margin-top: 4px; }
    .addr app-icon { color: var(--teal-600); margin-top: 2px; }
    .rate { display: flex; align-items: center; gap: 6px; margin-top: 8px; font-size: var(--fs-sm); font-weight: 600; }
    .fac { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
    .c-acts { display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap; }
    .c-acts .btn--icon { width: 36px; min-height: 36px; }
    .none { padding: 24px 0; }
    .map { display: none; }
    @media (min-width: 1024px) { .map { display: block; position: sticky; top: calc(var(--header-h) + 20px); } }
    .map-in {
      position: relative; height: 560px; border-radius: var(--r-xl); overflow: hidden;
      background: radial-gradient(60% 50% at 30% 30%, rgb(var(--brand-rgb) / 0.18), transparent), linear-gradient(160deg, var(--teal-50), var(--sand));
    }
    .map-in::before { content: ''; position: absolute; inset: 0; background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size: 48px 48px; opacity: 0.6; }
    .city { position: absolute; left: 24px; bottom: 20px; font-family: var(--font-display); font-size: 2.4rem; color: var(--teal-700); opacity: 0.35; }
    .pin { position: absolute; display: flex; align-items: center; gap: 6px; transform: translate(-50%, -50%); transition: transform var(--t) var(--ease-spring); }
    .pin app-icon { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: var(--ink); color: var(--ivory); box-shadow: var(--sh-2); }
    .pin em { font-style: normal; font-size: var(--fs-xs); font-weight: 700; padding: 3px 8px; border-radius: 99px; background: var(--white); box-shadow: var(--sh-1); }
    .pin.on { transform: translate(-50%, -50%) scale(1.18); z-index: 2; }
    .pin.on app-icon { background: var(--coral); }
  `,
})
export class Centres {
  protected readonly location = inject(LocationService);
  private readonly router = inject(Router);
  readonly city = input<string>();

  protected readonly active = signal(this.location.city().slug);
  protected readonly q = signal('');
  protected readonly selected = signal<string | null>(null);
  protected readonly cityName = computed(() => this.location.cities.find((c) => c.slug === this.active())?.name ?? '');
  protected readonly centres = computed(() => {
    const term = this.q().trim().toLowerCase();
    return this.location.centresIn(this.active()).filter((c) => !term || `${c.area} ${c.address}`.toLowerCase().includes(term));
  });

  constructor() {
    effect(() => {
      const c = this.city();
      if (c && this.location.cities.some((x) => x.slug === c)) this.active.set(c);
    });
  }

  protected pick(slug: string): void {
    this.active.set(slug);
    this.selected.set(null);
    this.router.navigate([], { queryParams: { city: slug }, replaceUrl: true });
  }

  protected encode(s: string): string {
    return encodeURIComponent(s);
  }
}
