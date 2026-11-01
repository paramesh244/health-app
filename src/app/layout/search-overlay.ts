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
        <div class="qbar">
          <app-icon name="search" [size]="22" />
          <input
            #input
            type="search"
            placeholder="Search tests, checkups or symptoms"
            [value]="query()"
            (input)="onInput($any($event.target).value)"
            (keydown)="onKey($event)"
            aria-label="Search"
            role="combobox"
            aria-controls="search-results"
            [attr.aria-expanded]="results().length > 0"
            [attr.aria-activedescendant]="results().length ? 'sr-' + active() : null"
          />
          <button type="button" class="esc" (click)="close()" aria-label="Close search"><kbd>Esc</kbd><span>Cancel</span></button>
        </div>

        <div class="body">
          @if (query().trim()) {
            @if (results().length) {
              <p class="eyebrow-sm">{{ results().length }} {{ results().length === 1 ? 'match' : 'matches' }}</p>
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
                    <span class="kind" [class.pkg]="r.kind === 'package'"><app-icon [name]="r.kind === 'package' ? 'sparkle' : 'flask'" [size]="17" /></span>
                    <span class="r-text">
                      <b>@for (part of parts(r.name); track $index) {@if (part.hit) {<mark>{{ part.text }}</mark>} @else {{{ part.text }}}}</b>
                      <small>{{ r.kind === 'package' ? 'Health checkup' : 'Lab test' }} · {{ r.parameterCount | count: 'parameter' }}</small>
                    </span>
                    <span class="r-price">{{ r.price | inr }}</span>
                    <app-icon class="go" name="arrow-right" [size]="16" />
                  </li>
                }
              </ul>
              <button type="button" class="all" (click)="submit()">
                See all results for “{{ query() }}” <app-icon name="arrow-right" [size]="16" />
              </button>
            } @else {
              <div class="none">
                <span class="none-icon"><app-icon name="search" [size]="22" /></span>
                <b>No matches for “{{ query() }}”</b>
                <p>Try a test name like “TSH” or an organ like “liver”.</p>
              </div>
            }
          } @else {
            @if (recent().length) {
              <section>
                <h3>Recent <button type="button" class="clear" (click)="recent.set([])">Clear</button></h3>
                <div class="recent">
                  @for (r of recent(); track r) {
                    <button type="button" (click)="onInput(r)"><app-icon name="clock" [size]="15" /> {{ r }}</button>
                  }
                </div>
              </section>
            }
            <section>
              <h3>Popular searches</h3>
              <div class="pills">
                @for (p of popular; track p) {
                  <button type="button" (click)="onInput(p)">{{ p }} <app-icon name="arrow-up-right" [size]="14" /></button>
                }
              </div>
            </section>
            <section>
              <h3>Browse by body system</h3>
              <div class="systems">
                @for (s of catalog.systems; track s.slug) {
                  <a [routerLink]="['/tests']" [queryParams]="{ system: s.slug }" (click)="close()">
                    <span class="s-icon"><app-icon [name]="s.icon" [size]="18" /></span> {{ s.name }}
                  </a>
                }
              </div>
            </section>
          }
        </div>

        <footer class="hints" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
          <span><kbd>↵</kbd> to open</span>
          <span><kbd>Esc</kbd> to close</span>
        </footer>
      }
    </dialog>
  `,
  styles: `
    .pal {
      margin: 9vh auto auto; padding: 0; border: 1px solid rgb(255 255 255 / 0.6); width: min(720px, calc(100vw - 24px));
      border-radius: var(--r-xl); background: var(--ivory); color: inherit; max-height: 78vh; overflow: hidden;
      box-shadow: 0 2px 6px rgb(var(--shadow-rgb) / 0.06), 0 40px 80px -24px rgb(var(--shadow-rgb) / 0.45);
    }
    .pal[open] { display: flex; flex-direction: column; animation: in 240ms var(--ease); }
    .pal::backdrop { background: rgb(var(--shadow-rgb) / 0.45); backdrop-filter: blur(8px); }
    @keyframes in { from { opacity: 0; transform: translateY(-10px) scale(0.985); } }

    /* Search row (not .field: that's the global form-field column) */
    .qbar { display: flex; align-items: center; gap: 14px; padding: 20px 20px 20px 24px; background: var(--white); border-bottom: 1px solid var(--line); }
    .qbar > app-icon { flex: none; color: var(--brand-600); }
    input { flex: 1; min-width: 0; height: 36px; border: 0; outline: 0; background: transparent; font-size: 1.15rem; color: var(--ink); }
    input::placeholder { color: var(--faint); }
    input::-webkit-search-cancel-button { display: none; }
    kbd {
      display: inline-grid; place-items: center; min-width: 22px; height: 22px; padding: 0 6px; border-radius: 6px;
      font: 600 11px var(--font-sans); color: var(--muted); background: var(--white); border: 1px solid var(--line-2); box-shadow: 0 1px 0 var(--line-2);
    }
    .esc { flex: none; display: grid; }
    .esc span { display: none; font-size: var(--fs-sm); font-weight: 600; color: var(--brand-600); }

    .body { flex: 1; overflow-y: auto; padding: 20px 24px 8px; }
    section + section { margin-top: 24px; }
    h3, .eyebrow-sm {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;
      font: 700 11px var(--font-sans); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted);
    }
    .clear { font-size: var(--fs-xs); font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--brand-600); }
    .clear:hover { color: var(--ink); }

    .recent { display: flex; flex-wrap: wrap; gap: 4px 18px; }
    .recent button { display: inline-flex; align-items: center; gap: 7px; padding: 4px 0; font-size: var(--fs-sm); font-weight: 500; color: var(--text-2); transition: color var(--t-fast); }
    .recent app-icon { color: var(--faint); }
    .recent button:hover { color: var(--ink); }

    .pills { display: flex; flex-wrap: wrap; gap: 8px; }
    .pills button {
      display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px 0 14px; border-radius: var(--r-pill);
      background: var(--white); border: 1px solid var(--line); font-size: var(--fs-sm); font-weight: 500; color: var(--text-2);
      transition: border-color var(--t-fast), color var(--t-fast), box-shadow var(--t-fast);
    }
    .pills app-icon { color: var(--faint); transition: color var(--t-fast), transform var(--t-fast); }
    .pills button:hover { border-color: var(--brand-200); color: var(--ink); box-shadow: var(--sh-1); }
    .pills button:hover app-icon { color: var(--accent-ink); transform: translate(1px, -1px); }

    .systems { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
    .systems a {
      display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: var(--r-md);
      background: var(--white); border: 1px solid var(--line); font-size: var(--fs-sm); font-weight: 600; color: var(--ink);
      transition: border-color var(--t-fast), box-shadow var(--t-fast);
    }
    .s-icon {
      flex: none; width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center;
      background: var(--tint); color: var(--brand-600); transition: background-color var(--t-fast), color var(--t-fast);
    }
    .systems a:hover { border-color: var(--brand-200); box-shadow: var(--sh-1); }
    .systems a:hover .s-icon { background: var(--brand-600); color: var(--white); }

    ul { display: flex; flex-direction: column; gap: 2px; margin: 0 -10px; }
    li { display: flex; align-items: center; gap: 14px; padding: 10px; border-radius: var(--r-md); cursor: pointer; }
    li.on { background: var(--white); box-shadow: var(--sh-1); }
    .kind { flex: none; width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--tint); color: var(--brand-600); }
    .kind.pkg { background: var(--accent-100); color: var(--accent-ink); }
    .r-text { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .r-text b { font-weight: 600; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    mark { background: none; color: var(--brand-600); text-decoration: underline; text-decoration-color: var(--brand-200); text-decoration-thickness: 2px; text-underline-offset: 3px; }
    .r-text small { color: var(--muted); font-size: var(--fs-xs); }
    .r-price { font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; }
    .go { color: var(--brand-600); opacity: 0; transform: translateX(-4px); transition: opacity var(--t-fast), transform var(--t-fast); }
    li.on .go { opacity: 1; transform: none; }
    .all {
      width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px; margin: 10px 0 12px; padding: 12px;
      border-radius: var(--r-md); border: 1px dashed var(--line-2); color: var(--brand-600); font-weight: 600; font-size: var(--fs-sm);
      transition: border-color var(--t-fast), background-color var(--t-fast);
    }
    .all:hover { border-color: var(--brand-400); background: var(--white); }
    .none { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 36px 12px 40px; text-align: center; }
    .none-icon { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; margin-bottom: 8px; background: var(--tint); color: var(--brand-600); }
    .none b { color: var(--ink); }
    .none p { color: var(--muted); font-size: var(--fs-sm); }

    .hints { display: flex; gap: 20px; padding: 12px 24px; border-top: 1px solid var(--line); background: var(--white); font-size: var(--fs-xs); color: var(--muted); }
    .hints span { display: inline-flex; align-items: center; gap: 4px; }
    .hints kbd { min-width: 20px; height: 20px; font-size: 10.5px; }

    @media (max-width: 639px) {
      .pal { margin: 0; width: 100vw; max-width: 100vw; height: 100dvh; max-height: 100dvh; border-radius: 0; border: 0; }
      .qbar { padding: 14px 16px; }
      input { font-size: 1.05rem; }
      .esc kbd { display: none; }
      .esc span { display: block; }
      .body { padding: 18px 16px 24px; }
      .systems { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .hints { display: none; }
    }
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

  /** Splits a result name around the first match of the query, so the match can be highlighted. */
  protected parts(name: string): { text: string; hit: boolean }[] {
    const q = this.query().trim();
    const at = q ? name.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (at < 0) return [{ text: name, hit: false }];
    return [
      { text: name.slice(0, at), hit: false },
      { text: name.slice(at, at + q.length), hit: true },
      { text: name.slice(at + q.length), hit: false },
    ];
  }

  private remember(q: string): void {
    const term = q.trim();
    if (term) this.recent.update((r) => [term, ...r.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 5));
  }
}
