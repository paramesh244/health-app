import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { CartService } from '../core/services/cart.service';
import { LocationService } from '../core/services/location.service';
import { UiService } from '../core/services/ui.service';
import { Icon } from '../shared/components/icon';
import { Logo } from '../shared/components/logo';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="strip">
      <div class="container strip-in">
        <span><app-icon name="shield-check" [size]="14" /> NABL accredited labs</span>
        <span class="hide-sm"><app-icon name="bolt" [size]="14" /> Collection in 60 mins</span>
        <span class="hide-sm"><app-icon name="tag" [size]="14" /> Free home collection over ₹999</span>
      </div>
    </div>
    <header class="bar" #bar [class.scrolled]="scrolled()">
      <div class="container inner">
        <a routerLink="/" class="brand" aria-label="Home"><app-logo /></a>

        <button type="button" class="loc" (click)="ui.openLocation()" aria-label="Change city">
          <app-icon name="pin" [size]="18" />
          <span class="loc-text">
            <small>Collecting in</small>
            <b>{{ location.city().name }} <app-icon name="chevron-down" [size]="14" /></b>
          </span>
        </button>

        <button type="button" class="search" #dockBar [class.away]="heroOwnsSearch()" (click)="ui.openSearch()" aria-label="Search tests and checkups">
          <app-icon name="search" [size]="18" />
          <span>Search tests, checkups or symptoms</span>
          <kbd>⌘K</kbd>
        </button>

        <nav class="nav" aria-label="Primary">
          <a routerLink="/packages" routerLinkActive="on">Checkups</a>
          <a routerLink="/tests" routerLinkActive="on">Lab tests</a>
          <a routerLink="/centres" routerLinkActive="on">Centres</a>
        </nav>

        <div class="actions">
          <button type="button" class="icon-btn search-sm" #dockIcon [class.away]="heroOwnsSearch()" (click)="ui.openSearch()" aria-label="Search">
            <app-icon name="search" [size]="20" />
          </button>
          <a routerLink="/cart" class="icon-btn cart" [attr.aria-label]="'Cart, ' + cart.count() + ' items'">
            <app-icon name="bag" [size]="20" />
            @if (cart.count()) {
              <span class="count">{{ cart.count() }}</span>
            }
          </a>
          @if (auth.user(); as user) {
            <div class="acct">
              <button type="button" class="avatar" (click)="menu.set(!menu())" [attr.aria-expanded]="menu()" aria-haspopup="menu" aria-label="Account menu">
                @if (user.name.trim()) {
                  {{ user.name.trim().charAt(0) }}
                } @else {
                  <app-icon name="user" [size]="18" />
                }
              </button>
              @if (menu()) {
                <div class="menu" role="menu">
                  <p class="hello">Hi, {{ auth.firstName() }}<small>+91 {{ user.phone }}</small></p>
                  <a role="menuitem" routerLink="/account/bookings" (click)="menu.set(false)"><app-icon name="calendar" [size]="18" /> My bookings</a>
                  <a role="menuitem" routerLink="/account/reports" (click)="menu.set(false)"><app-icon name="report" [size]="18" /> Reports</a>
                  <a role="menuitem" routerLink="/account/family" (click)="menu.set(false)"><app-icon name="users" [size]="18" /> Family members</a>
                  <a role="menuitem" routerLink="/account/addresses" (click)="menu.set(false)"><app-icon name="home" [size]="18" /> Addresses</a>
                  <a role="menuitem" routerLink="/account/profile" (click)="menu.set(false)"><app-icon name="user" [size]="18" /> Profile</a>
                  <button role="menuitem" type="button" (click)="logout()"><app-icon name="logout" [size]="18" /> Log out</button>
                </div>
              }
            </div>
          } @else {
            <a routerLink="/login" class="btn btn--sm login">Log in</a>
          }
        </div>
      </div>
    </header>

    <!-- Stand-in that flies between the hero search and the navbar. Outside .bar, whose
         backdrop-filter would otherwise trap a fixed child. -->
    <div class="ghost" #ghost [class.on]="ui.searchMorphing()" aria-hidden="true">
      <app-icon class="g-icon" name="search" [size]="20" />
      <span class="g-hero"></span>
      <span class="g-text">Search tests, checkups or symptoms</span>
      <kbd class="g-kbd">⌘K</kbd>
      <span class="g-btn">Search</span>
    </div>
  `,
  styles: `
    :host { display: contents; }
    .strip { background: var(--ink); color: var(--teal-100); font-size: 12px; font-weight: 500; }
    .strip-in { display: flex; justify-content: center; gap: 32px; height: 34px; align-items: center; }
    .strip span { display: inline-flex; gap: 6px; align-items: center; }
    .strip app-icon { color: var(--gold); }
    .bar {
      position: sticky; top: 0; z-index: 50;
      background: rgb(var(--canvas-rgb) / 0.86); backdrop-filter: saturate(1.4) blur(14px);
      border-bottom: 1px solid transparent; transition: border-color var(--t), box-shadow var(--t);
    }
    .bar.scrolled { border-color: var(--line); box-shadow: 0 6px 24px -18px rgb(var(--shadow-rgb) / 0.4); }
    .inner { display: flex; align-items: center; gap: 16px; height: var(--header-h); }
    .loc {
      display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 8px; border-radius: var(--r-md);
      text-align: left; transition: background var(--t-fast);
    }
    .loc:hover { background: var(--sand); }
    .loc > app-icon { color: var(--coral); }
    .loc-text { display: flex; flex-direction: column; line-height: 1.2; }
    .loc-text small { font-size: 11px; color: var(--muted); }
    .loc-text b { display: inline-flex; align-items: center; gap: 2px; font-size: var(--fs-sm); color: var(--ink); }
    .search {
      flex: 1; max-width: 420px; display: flex; align-items: center; gap: 10px; height: 46px; padding: 0 8px 0 16px;
      border-radius: var(--r-pill); background: var(--white); border: 1.5px solid var(--line);
      color: var(--faint); font-size: var(--fs-sm); transition: border-color var(--t-fast), box-shadow var(--t-fast);
    }
    .search:hover { border-color: var(--teal-400); box-shadow: var(--sh-1); }
    .search span { flex: 1; text-align: left; }
    .search app-icon { color: var(--ink); }
    kbd { font: 600 11px var(--font-sans); padding: 4px 8px; border-radius: 8px; background: var(--sand); color: var(--muted); }
    .nav { display: flex; gap: 4px; margin-left: auto; }
    .nav a { padding: 8px 14px; border-radius: var(--r-pill); font-weight: 600; font-size: var(--fs-sm); color: var(--text-2); transition: background var(--t-fast), color var(--t-fast); }
    .nav a:hover { background: var(--sand); color: var(--ink); }
    .nav a.on { color: var(--ink); background: var(--sand); }
    .actions { display: flex; align-items: center; gap: 8px; }
    .icon-btn {
      position: relative; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center;
      background: var(--white); border: 1px solid var(--line); color: var(--ink); transition: all var(--t-fast);
    }
    .icon-btn:hover { border-color: var(--ink); }
    .count {
      position: absolute; top: -3px; right: -3px; min-width: 20px; height: 20px; padding: 0 5px;
      border-radius: 99px; background: var(--coral); color: var(--on-accent); font-size: 11px; font-weight: 700;
      display: grid; place-items: center; border: 2px solid var(--ivory); animation: pop 360ms var(--ease-spring);
    }
    @keyframes pop { from { transform: scale(0.4); } }
    .acct { position: relative; }
    .avatar {
      width: 44px; height: 44px; border-radius: 50%; background: var(--teal-600); color: var(--white);
      font-family: var(--font-display); font-size: 1.2rem; display: grid; place-items: center;
      box-shadow: 0 0 0 3px var(--ivory), 0 0 0 4.5px var(--teal-200);
    }
    .menu {
      position: absolute; right: 0; top: calc(100% + 12px); width: 240px; padding: 8px;
      background: var(--white); border: 1px solid var(--line); border-radius: var(--r-md); box-shadow: var(--sh-3);
      display: flex; flex-direction: column; animation: drop 200ms var(--ease);
    }
    @keyframes drop { from { opacity: 0; transform: translateY(-6px); } }
    .hello { padding: 10px 12px 12px; font-weight: 700; display: flex; flex-direction: column; border-bottom: 1px solid var(--line); margin-bottom: 6px; }
    .hello small { font-weight: 500; color: var(--muted); }
    .menu a, .menu button { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--r-sm); font-size: var(--fs-sm); font-weight: 500; text-align: left; }
    .menu a:hover, .menu button:hover { background: var(--ivory); }
    .menu app-icon { color: var(--teal-600); }
    .search-sm { display: none; }
    @media (max-width: 1100px) { .nav { display: none; } .search { margin-left: auto; } }
    @media (max-width: 959px) {
      .search { display: none; }
      .search-sm { display: grid; }
      .actions { margin-left: auto; }
      .login { display: none; }
      .acct { display: none; }
      .hide-sm { display: none !important; }
    }
    .search.away, .search-sm.away { visibility: hidden; }

    .ghost {
      position: fixed; top: 0; left: 0; z-index: 60; display: none; overflow: hidden; pointer-events: none;
      border-radius: var(--r-pill); background: var(--white); border: 1.5px solid var(--line);
      will-change: left, top, width, height;
    }
    .ghost.on { display: block; }
    .ghost > * { position: absolute; top: 50%; white-space: nowrap; }
    .g-icon { left: 0; transform-origin: left center; }
    .g-hero { font-size: 1.06rem; color: var(--faint); transform: translateY(-50%); }
    .g-text { font-size: var(--fs-sm); color: var(--faint); transform: translateY(-50%); }
    .g-kbd { transform: translateY(-50%); }
    .g-btn {
      display: grid; place-items: center; border-radius: var(--r-pill); background: var(--accent); color: var(--on-accent);
      font-weight: 600; transform-origin: right center;
    }

    @media (max-width: 479px) {
      .brand app-logo ::ng-deep .word { font-size: 1.1rem; }
      .loc-text small { display: none; }
      .inner { gap: 8px; }
    }
  `,
})
export class Header {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  protected readonly location = inject(LocationService);
  protected readonly ui = inject(UiService);
  private readonly router = inject(Router);
  protected readonly scrolled = signal(false);
  protected readonly menu = signal(false);

  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');
  private readonly dockBar = viewChild.required<ElementRef<HTMLElement>>('dockBar');
  private readonly dockIcon = viewChild.required<ElementRef<HTMLElement>>('dockIcon');
  private readonly ghost = viewChild.required<ElementRef<HTMLElement>>('ghost');

  /** The hero shows its own search, so the navbar's stays hidden (also while the ghost is flying). */
  protected readonly heroOwnsSearch = computed(
    () => !!this.ui.heroSearch() && (this.ui.heroSearchVisible() || this.ui.searchMorphing()),
  );

  /** Flight progress: 0 = sitting in the hero, 1 = docked in the navbar. */
  private progress = 1;
  private frame = 0;

  constructor() {
    // A hero search mounting or unmounting resets the dock without animating.
    effect(() => {
      const hero = this.ui.heroSearch();
      untracked(() => {
        cancelAnimationFrame(this.frame);
        this.ui.searchMorphing.set(false);
        const visible = !!hero && this.belowBar(hero);
        this.ui.heroSearchVisible.set(visible);
        this.progress = visible ? 0 : 1;
      });
    });
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 8);
    this.syncDock();
  }

  /** Dock as soon as the hero search's top edge reaches the navbar; undock when it drops back below. */
  private syncDock(): void {
    const hero = this.ui.heroSearch();
    if (!hero) return;
    const visible = this.belowBar(hero);
    if (visible === this.ui.heroSearchVisible()) return;
    this.ui.heroSearchVisible.set(visible);
    this.fly(visible ? 0 : 1);
  }

  private belowBar(el: HTMLElement): boolean {
    return el.getBoundingClientRect().top >= this.bar().nativeElement.getBoundingClientRect().bottom;
  }

  /**
   * Tweens the ghost between the hero search and the navbar slot (the bar on desktop, the
   * icon button on small screens). Flying down, the hero is re-measured every frame so the
   * ghost lands on it even while the page keeps scrolling; flying up, its start is frozen so
   * a fast scroll can't drag the ghost off-screen first. Reversing mid-flight simply turns
   * the tween around from wherever it is.
   */
  private fly(to: 0 | 1): void {
    const hero = this.ui.heroSearch();
    const bar = this.dockBar().nativeElement;
    const slot = getComputedStyle(bar).display === 'none' ? this.dockIcon().nativeElement : bar;
    cancelAnimationFrame(this.frame);
    if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.progress = to;
      this.ui.searchMorphing.set(false);
      return;
    }

    const g = this.ghost().nativeElement;
    const [icon, heroText, text, kbd, btn] = Array.from(g.children) as HTMLElement[];
    const toSlot = slot === bar;
    // Inner offsets don't change while scrolling, so measure them once.
    const offset = (el: Element | null, box: HTMLElement) => (el ? el.getBoundingClientRect().left - box.getBoundingClientRect().left : 0);
    const heroIcon = hero.querySelector('app-icon');
    const slotIcon = slot.querySelector('app-icon');
    const heroBtn = hero.querySelector('.btn')!.getBoundingClientRect();
    const heroBox = hero.getBoundingClientRect();
    const iconFrom = { x: offset(heroIcon, hero), s: (heroIcon?.getBoundingClientRect().width ?? 22) / 20 };
    const iconTo = { x: offset(slotIcon, slot), s: (slotIcon?.getBoundingClientRect().width ?? 18) / 20 };
    heroText.textContent = hero.querySelector('.typing')?.textContent ?? '';
    heroText.style.left = `${offset(hero.querySelector('.field'), hero)}px`;
    text.style.left = `${offset(slot.querySelector('span'), slot)}px`;
    kbd.style.right = `${slot.getBoundingClientRect().right - (slot.querySelector('kbd')?.getBoundingClientRect().right ?? 0)}px`;
    Object.assign(btn.style, {
      right: `${heroBox.right - heroBtn.right}px`,
      width: `${heroBtn.width}px`,
      height: `${heroBtn.height}px`,
      marginTop: `${-heroBtn.height / 2}px`,
    });

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    const duration = 520;
    const start = performance.now();
    const from = this.progress;
    this.ui.searchMorphing.set(true);

    const step = (now: number) => {
      const t = clamp((now - start) / (duration * Math.abs(to - from) || 1));
      const p = (this.progress = lerp(from, to, t));
      const e = ease(p);
      const lift = Math.sin(Math.PI * p);
      const a = to === 1 ? heroBox : hero.getBoundingClientRect();
      const b = slot.getBoundingClientRect();

      Object.assign(g.style, {
        left: `${lerp(a.left, b.left, e)}px`,
        top: `${lerp(a.top, b.top, e)}px`,
        width: `${lerp(a.width, b.width, e)}px`,
        height: `${lerp(a.height, b.height, e)}px`,
        borderColor: `color-mix(in oklab, var(--line-2), var(--line) ${e * 100}%)`,
        boxShadow: `0 ${lerp(18, 0, e) + lift * 16}px ${lerp(36, 0, e) + lift * 30}px -18px rgb(var(--shadow-rgb) / ${0.32 * (1 - e) + lift * 0.28})`,
      });
      icon.style.transform = `translate(${lerp(iconFrom.x, iconTo.x, e)}px, -50%) scale(${lerp(iconFrom.s, iconTo.s, e)})`;
      icon.style.color = `color-mix(in oklab, var(--brand-600), var(--ink) ${e * 100}%)`;
      heroText.style.opacity = `${clamp(1 - p / 0.3)}`;
      text.style.opacity = kbd.style.opacity = `${toSlot ? clamp((p - 0.6) / 0.4) : 0}`;
      btn.style.opacity = `${clamp(1 - p / 0.4)}`;
      btn.style.transform = `scale(${lerp(1, 0.6, clamp(p / 0.4))})`;

      if (t < 1) this.frame = requestAnimationFrame(step);
      else this.ui.searchMorphing.set(false);
    };
    this.frame = requestAnimationFrame(step);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (this.menu() && !(e.target as HTMLElement).closest('.acct')) this.menu.set(false);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    const typing = (e.target as HTMLElement).closest('input, textarea, select');
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
      e.preventDefault();
      this.ui.openSearch();
    }
    if (e.key === 'Escape') this.menu.set(false);
  }

  protected logout(): void {
    this.menu.set(false);
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
