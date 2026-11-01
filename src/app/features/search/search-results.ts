import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { startWith, switchMap } from 'rxjs';
import { CatalogService } from '../../core/services/catalog.service';
import { UiService } from '../../core/services/ui.service';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { ItemCard } from '../../shared/components/item-card';
import { SkeletonCards } from '../../shared/components/skeleton-card';

@Component({
  selector: 'app-search-results',
  imports: [RouterLink, Icon, ItemCard, SkeletonCards, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page">
      <p class="eyebrow">Search results</p>
      <div class="head">
        <h1 class="page-title">“{{ q() }}”</h1>
        <button type="button" class="btn btn--ghost btn--sm" (click)="ui.openSearch()"><app-icon name="search" [size]="16" /> New search</button>
      </div>

      @if (results(); as r) {
        @if (r.length) {
          @if (packages().length) {
            <h2 class="sub">Checkups <span>{{ packages().length }}</span></h2>
            <div class="grid grid--cards">
              @for (i of packages(); track i.id) { <app-item-card [item]="i" /> }
            </div>
          }
          @if (tests().length) {
            <h2 class="sub">Lab tests <span>{{ tests().length }}</span></h2>
            <div class="grid grid--cards">
              @for (i of tests(); track i.id) { <app-item-card [item]="i" /> }
            </div>
          }
        } @else {
          <app-empty-state icon="search" heading="No results found" text="Check the spelling, or browse by body system and health concern.">
            <a routerLink="/tests" class="btn">Browse lab tests</a>
            <a routerLink="/packages" class="btn btn--ghost">See checkups</a>
          </app-empty-state>
        }
      } @else {
        <div class="grid grid--cards"><app-skeleton-cards [count]="6" /></div>
      }
    </div>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; margin: 8px 0 32px; }
    .sub { font-size: var(--fs-xl); margin: 32px 0 16px; display: flex; align-items: center; gap: 10px; }
    .sub span { font: 700 var(--fs-xs) var(--font-sans); padding: 3px 10px; border-radius: 99px; background: var(--sand); color: var(--muted); }
  `,
})
export class SearchResults {
  private readonly catalog = inject(CatalogService);
  protected readonly ui = inject(UiService);
  readonly q = input('');

  protected readonly results = toSignal(
    toObservable(this.q).pipe(switchMap((q) => this.catalog.list({ q, sort: undefined }).pipe(startWith(undefined)))),
  );
  protected readonly packages = computed(() => this.results()?.filter((i) => i.kind === 'package') ?? []);
  protected readonly tests = computed(() => this.results()?.filter((i) => i.kind === 'test') ?? []);
}
