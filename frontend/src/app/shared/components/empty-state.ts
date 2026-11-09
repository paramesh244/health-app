import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ring"><app-icon [name]="icon()" [size]="30" /></div>
    <h3>{{ heading() }}</h3>
    <p>{{ text() }}</p>
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; padding: 56px 16px; }
    .ring {
      width: 76px; height: 76px; border-radius: 50%; display: grid; place-items: center;
      background: radial-gradient(circle, var(--white) 55%, var(--teal-50) 56%); color: var(--teal-600);
      box-shadow: 0 0 0 10px var(--teal-50); margin-bottom: 12px;
    }
    h3 { font-size: var(--fs-xl); }
    p { color: var(--muted); max-width: 40ch; }
    .actions { margin-top: 8px; display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
  `,
})
export class EmptyState {
  readonly icon = input('sparkle');
  readonly heading = input.required<string>();
  readonly text = input('');
}
