import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

export interface Crumb {
  label: string;
  link?: string;
  query?: Record<string, string>;
}

@Component({
  selector: 'app-breadcrumb',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Breadcrumb">
      <ol>
        @for (c of items(); track c.label; let last = $last) {
          <li>
            @if (c.link && !last) {
              <a [routerLink]="c.link" [queryParams]="c.query">{{ c.label }}</a>
              <app-icon name="chevron-right" [size]="14" />
            } @else {
              <span aria-current="page">{{ c.label }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    ol { display: flex; flex-wrap: wrap; gap: 6px; font-size: var(--fs-sm); color: var(--muted); }
    li { display: inline-flex; align-items: center; gap: 6px; }
    a:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
    span[aria-current] { color: var(--ink); font-weight: 600; }
  `,
})
export class Breadcrumb {
  readonly items = input.required<Crumb[]>();
}
