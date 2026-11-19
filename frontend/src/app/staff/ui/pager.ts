import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** "21–40 of 132" plus previous/next. Pages are 0-based like the API. */
@Component({
  selector: 'st-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() > 0) {
      <nav class="st-pager" aria-label="Pages">
        <span>{{ page() * size() + 1 }}–{{ min((page() + 1) * size(), total()) }} of {{ total() }}</span>
        <div>
          <button type="button" class="btn btn--ghost btn--sm" [disabled]="page() === 0" (click)="go.emit(page() - 1)">Previous</button>
          <button type="button" class="btn btn--ghost btn--sm" [disabled]="page() + 1 >= totalPages()" (click)="go.emit(page() + 1)">Next</button>
        </div>
      </nav>
    }
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly total = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly go = output<number>();
  protected readonly min = Math.min;
}
