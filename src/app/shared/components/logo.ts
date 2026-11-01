import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BRAND } from '../../core/config/brand';

@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" width="100%" height="100%">
        <rect width="40" height="40" rx="12" class="bg" />
        <path d="M20 8c-4 6-8 10.4-8 15.2a8 8 0 0 0 16 0C28 18.4 24 14 20 8Z" class="drop" />
        <text x="20" y="27.4" text-anchor="middle" class="initial">{{ brand.initial }}</text>
      </svg>
    </span>
    <span class="word">{{ brand.name }}</span>
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 10px; }
    .mark { width: 36px; height: 36px; flex: none; }
    .bg { fill: var(--ink); }
    .drop { fill: var(--coral); }
    .initial { font: 600 11px var(--font-sans); fill: var(--ivory); }
    .word {
      font-family: var(--font-display);
      font-size: 1.32rem;
      font-weight: 500;
      letter-spacing: -0.02em;
      color: var(--ink);
      white-space: nowrap;
    }
    :host(.inverse) .bg { fill: var(--ivory); }
    :host(.inverse) .initial { fill: var(--ink); }
    :host(.inverse) .word { color: var(--ivory); }
    :host(.compact) .word { display: none; }
  `,
})
export class Logo {
  protected readonly brand = inject(BRAND);
  readonly inverse = input(false);
}
