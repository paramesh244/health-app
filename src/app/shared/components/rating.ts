import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="stars" [style.--pct]="(value() / 5) * 100 + '%'" [attr.aria-label]="value() + ' out of 5'">★★★★★</span>`,
  styles: `
    .stars {
      font-size: 15px; letter-spacing: 2px; line-height: 1;
      background: linear-gradient(90deg, var(--gold) var(--pct), var(--sand-2) var(--pct));
      -webkit-background-clip: text; background-clip: text; color: transparent;
    }
  `,
})
export class Rating {
  readonly value = input(5);
}
