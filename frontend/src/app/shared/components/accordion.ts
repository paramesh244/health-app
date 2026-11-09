import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { Icon } from './icon';

let nextId = 0;

@Component({
  selector: 'app-accordion-item',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 class="h">
      <button type="button" class="trigger" [attr.aria-expanded]="open()" [attr.aria-controls]="id" (click)="open.set(!open())">
        <span class="label">{{ heading() }}</span>
        @if (meta()) {
          <span class="meta">{{ meta() }}</span>
        }
        <span class="chev"><app-icon name="plus" [size]="18" /></span>
      </button>
    </h3>
    <div class="region" [id]="id" role="region" [class.open]="open()">
      <div class="clip"><div class="content"><ng-content /></div></div>
    </div>
  `,
  styles: `
    :host { display: block; border-bottom: 1px solid var(--line); }
    .h { font: inherit; margin: 0; }
    .trigger {
      width: 100%; display: flex; align-items: center; gap: 12px; text-align: left;
      padding: 18px 0; font-weight: 600; font-size: var(--fs-md); color: var(--ink);
    }
    .label { flex: 1; }
    .meta { font-size: var(--fs-sm); color: var(--muted); font-weight: 500; }
    .chev {
      width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center;
      background: var(--sand); flex: none; transition: transform var(--t) var(--ease), background var(--t);
    }
    [aria-expanded='true'] .chev { transform: rotate(45deg); background: var(--ink); color: var(--ivory); }
    .region { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--t) var(--ease); }
    .region.open { grid-template-rows: 1fr; }
    .clip { overflow: hidden; }
    .content { padding: 0 0 20px; color: var(--text-2); }
  `,
})
export class AccordionItem {
  readonly heading = input.required<string>();
  readonly meta = input('');
  readonly open = model(false);
  protected readonly id = `acc-${nextId++}`;
}
