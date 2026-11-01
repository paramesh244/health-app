import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-stepper',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="steps">
      @for (s of steps(); track s; let i = $index) {
        <li [class.done]="i < current()" [class.current]="i === current()">
          <button type="button" [disabled]="i >= current()" (click)="go.emit(i)" [attr.aria-current]="i === current() ? 'step' : null">
            <span class="dot">
              @if (i < current()) {
                <app-icon name="check" [size]="14" [stroke]="2.6" />
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span class="lbl">{{ s }}</span>
          </button>
        </li>
      }
    </ol>
  `,
  styles: `
    .steps { display: flex; gap: 6px; counter-reset: s; }
    li { flex: 1; position: relative; }
    li:not(:last-child)::after {
      content: ''; position: absolute; top: 15px; left: calc(50% + 22px); right: calc(-50% + 22px);
      height: 2px; background: var(--line-2); border-radius: 2px;
    }
    li.done::after { background: var(--teal-600); }
    button { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: default; }
    li.done button { cursor: pointer; }
    .dot {
      width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center;
      font-size: var(--fs-sm); font-weight: 700; background: var(--white); color: var(--muted);
      border: 1.5px solid var(--line-2); transition: all var(--t) var(--ease);
    }
    .current .dot { background: var(--ink); border-color: var(--ink); color: var(--ivory); box-shadow: 0 0 0 5px var(--teal-100); }
    .done .dot { background: var(--teal-600); border-color: var(--teal-600); color: var(--white); }
    .lbl { font-size: var(--fs-xs); font-weight: 600; color: var(--muted); text-align: center; }
    .current .lbl { color: var(--ink); }
    @media (max-width: 479px) { .lbl { display: none; } li:not(:last-child)::after { left: calc(50% + 20px); right: calc(-50% + 20px); } }
  `,
})
export class Stepper {
  readonly steps = input.required<string[]>();
  readonly current = input(0);
  readonly go = output<number>();
}
