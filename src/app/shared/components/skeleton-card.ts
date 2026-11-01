import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (i of slots(); track $index) {
      <div class="sk" aria-hidden="true">
        <div class="skeleton" style="width: 40%; height: 20px"></div>
        <div class="skeleton" style="width: 85%; height: 22px"></div>
        <div class="skeleton" style="width: 60%; height: 14px"></div>
        <div class="skeleton" style="width: 70%; height: 14px; margin-top: auto"></div>
        <div class="row"><div class="skeleton" style="width: 72px; height: 28px"></div><div class="skeleton" style="width: 92px; height: 40px; border-radius: 99px"></div></div>
      </div>
    }
    <span class="visually-hidden" role="status">Loading…</span>
  `,
  styles: `
    :host { display: contents; }
    .sk { display: flex; flex-direction: column; gap: 14px; padding: 20px; min-height: 260px; border-radius: var(--r-lg); border: 1px solid var(--line); background: var(--white); }
    .row { display: flex; justify-content: space-between; align-items: flex-end; }
  `,
})
export class SkeletonCards {
  readonly count = input(4);
  protected slots() {
    return Array.from({ length: this.count() });
  }
}
