import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogItem } from '../core/models/catalog.model';
import { CatalogService } from '../core/services/catalog.service';
import { UiService } from '../core/services/ui.service';
import { persistedSignal } from '../core/services/persisted-signal';
import { Icon } from '../shared/components/icon';
import { CountPipe, InrPipe } from '../shared/pipes/format.pipes';

const POPULAR = ['Full body checkup', 'Thyroid', 'Vitamin D', 'HbA1c', 'CBC', 'Lipid profile', 'Dengue', 'PCOD'];

@Component({
  selector: 'app-search-overlay',
  imports: [Icon, InrPipe, CountPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="pal" (close)="ui.searchOpen.set(false)" (click)="onBackdrop($event)" aria-label="Search">
      @if (ui.searchOpen()) {
        <div class="field">
          <app-icon name="search" [size]="22" />
          <input
            #input
            type="search"
            placeholder="Search tests, checkups, organs or symptoms"
            [value]="query()"
            (input)="onInput($any($event.target).value)"
            (keydown)="onKey($event)"
            aria-label="Search"
            role="combobox"
            aria-controls="search-results"
            [attr.aria-expanded]="results().length > 0"
            [attr.aria-activedescendant]="results().length ? 'sr-' + active() : null"
          />
          <button type="button" class="esc" (click)="close()" aria-label="Close search">Esc</button>
        </div>

        <div class="body">
          @if (query().trim()) {
            @if (results().length) {
              <ul id="search-results" role="listbox">
                @for (r of results(); track r.id; let i = $index) {
                  <li
                    role="option"
                    [id]="'sr-' + i"
                    [attr.aria-selected]="i === active()"
                    [class.on]="i === active()"
                    (mouseenter)="active.set(i)"
                    (click)="open(r)"
                  >
                    <span class="kind" [class.pkg]="r.kind === 'package'"><app-icon [name]="r.kind === 'package' ? 'sparkle' : 'flask'" [size]="16" /></span>
                    <span class="r-text">
                      <b>{{ r.name }}</b>
                      <small>{{ r.kind === 'package' ? 'Health checkup' : 'Lab test' }} · {{ r.parameterCount | count: 'parameter' }}</small>
                    </span>
                    <span class="r-price">{{ r.price | inr }}</span>
                  </li>
                }
              </ul>
              <button type="button" class="all" (click)="submit()">
                See all results for “{{ query() }}” <app-icon name="arrow-right" [size]="16" />
              </button>
            } @else {
              <p class="none">No matches for “{{ query() }}”. Try a test name like “TSH” or an organ like “liver”.</p>
            }
          } @else {
            @if (recent().length) {
              <section>
                <h3>Recent <button type="button" class="clear" (click)="recent.set([])">Clear</button></h3>
                <div class="chips">
                  @for (r of recent(); track r) {
                    <button type="button" class="chip" (click)="onInput(r)"><app-icon name="clock" [size]="14" /> {{ r }}</button>
                  }
                </div>
              </section>
            }
            <section>
              <h3>Popular searches</h3>
              <div class="chips">
                @for (p of popular; track p) {
                  <button type="button" class="chip" (click)="onInput(p)">{{ p }}</button>
                }
              </div>
            </section>
            <section>
              <h3>Browse by body system</h3>
              <div class="systems">
                @for (s of catalog.systems; track s.slug) {
                  <a [routerLink]="['/tests']" [queryParams]="{ system: s.slug }" (click)="close()">
                    <app-icon [name]="s.icon" [size]="20" /> {{ s.name }}
                  </a>
                }
              </div>
            </section>
          }
        </div>
      }
    </dialog>
  `,
  styles: `
    .pal {
      margin: 10vh auto auto; padding: 0; border: 0; width: min(680px, calc(100vw - 24px));
      border-radius: var(--r-xl); background: var(--ivory); box-shadow: var(--sh-3); color: inherit;
      max-height: 76vh; overflow: hidden;
    }
    .pal[open] { display: flex; flex-direction: column; animation: in 220ms var(--ease); }
    .pal::backdrop { background: rgb(var(--shadow-rgb) / 0.5); backdrop-filter: blur(6px); }
    @keyframes in { from { opacity: 0; transform: translateY(-12px) scale(0.98); } }
    .field { display: flex; align-items: center; gap: 12px; padding: 18px 20px; border-bottom: 1px solid var(--line); background: var(--white); }
    .field app-icon { color: var(--teal-600); }
    input { flex: 1; border: 0; outline: 0; background: transparent; font-size: 1.1rem; min-width: 0; }
    input::-webkit-search-cancel-button { display: none; }
    .esc { font-size: 11px; font-weight: 700; padding: 5px 9px; border-radius: 8px; background: var(--sand); color: var(--muted); }
    .body { overflow-y: auto; padding: 12px; }
    ul { display: flex; flex-direction: column; gap: 2px; }
    li { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: var(--r-md); cursor: pointer; }
    li.on { background: var(--white); box-shadow: var(--sh-1); }
    .kind { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--teal-50); color: var(--teal-600); flex: none; }
    .kind.pkg { background: var(--coral-100); color: var(--coral-600); }
    .r-text { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .r-text b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .r-text small { color: var(--muted); font-size: var(--fs-xs); }
    .r-price { font-weight: 700; }
    .all { width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 14px; margin-top: 6px; color: var(--teal-600); font-weight: 600; border-top: 1px solid var(--line); }
    .none { padding: 32px 12px; text-align: center; color: var(--muted); }
    section { padding: 8px 8px 16px; }
    h3 { font: 700 var(--fs-xs) var(--font-sans); letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); margin-bottom: 12px; display: flex; justify-content: space-between; }
    .clear { font-size: var(--fs-xs); color: var(--teal-600); text-transform: none; letter-spacing: 0; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip { height: 34px; }
    .systems { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
    .systems a { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--r-md); background: var(--white); border: 1px solid var(--line); font-size: var(--fs-sm); font-weight: 600; transition: border-color var(--t-fast); }
    .systems a:hover { border-color: var(--teal-400); }
    .systems app-icon { color: var(--teal-600); }
    @media (max-width: 639px) { .pal { margin: 0; width: 100vw; max-width: 100vw; height: 100dvh; max-height: 100dvh; border-radius: 0; } }
  `,
})
export class SearchOverlay {
  protected readonly ui = inject(UiService);
  protected readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private readonly input = viewChild<ElementRef<HTMLInputElement>>('input');

  protected readonly popular = POPULAR;
  protected readonly query = signal('');
  protected readonly active = signal(0);
  protected readonly recent = persistedSignal<string[]>('recent-search', []);
  protected readonly results = computed(() => this.catalog.search(this.query(), 7));

  constructor() {
    effect(() => {
      const el = this.dlg().nativeElement;
      if (this.ui.searchOpen() && !el.open) {
        el.showModal();
        this.query.set('');
        setTimeout(() => this.input()?.nativeElement.focus());
      }
      if (!this.ui.searchOpen() && el.open) el.close();
    });
  }

  protected onInput(v: string): void {
    this.query.set(v);
    this.active.set(0);
    this.input()?.nativeElement.focus();
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.results().length;
    if (e.key === 'ArrowDown' && n) {
      e.preventDefault();
      this.active.set((this.active() + 1) % n);
    } else if (e.key === 'ArrowUp' && n) {
      e.preventDefault();
      this.active.set((this.active() - 1 + n) % n);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const hit = this.results()[this.active()];
      hit ? this.open(hit) : this.submit();
    }
  }

  protected open(item: CatalogItem): void {
    this.remember(this.query());
    this.close();
    this.router.navigate([item.kind === 'package' ? '/packages' : '/tests', item.slug]);
  }

  protected submit(): void {
    const q = this.query().trim();
    if (!q) return;
    this.remember(q);
    this.close();
    this.router.navigate(['/search'], { queryParams: { q } });
  }

  protected close(): void {
    this.ui.searchOpen.set(false);
  }

  protected onBackdrop(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.close();
  }

  private remember(q: string): void {
    const term = q.trim();
    if (term) this.recent.update((r) => [term, ...r.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 5));
  }
}
