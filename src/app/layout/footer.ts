import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BRAND } from '../core/config/brand';
import { TESTS } from '../data/mock/tests';
import { LocationService } from '../core/services/location.service';
import { Icon } from '../shared/components/icon';
import { Logo } from '../shared/components/logo';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer>
      <div class="container">
        <div class="top">
          <div class="about">
            <app-logo class="inverse" />
            <p class="tag">{{ brand.tagline }}.</p>
            <div class="accr">
              <span><app-icon name="award" [size]="16" /> NABL</span>
              <span><app-icon name="shield-check" [size]="16" /> ISO 15189</span>
              <span><app-icon name="check-circle" [size]="16" /> ICMR approved</span>
            </div>
            <div class="contact">
              <a [href]="'tel:' + brand.supportPhone.replace(' ', '')"><app-icon name="phone" [size]="16" /> {{ brand.supportPhone }}</a>
              <a [href]="'mailto:' + brand.supportEmail"><app-icon name="mail" [size]="16" /> {{ brand.supportEmail }}</a>
              <a [href]="brand.whatsappUrl('Hi! I need help with a booking.')" target="_blank" rel="noopener"><app-icon name="whatsapp" [size]="16" /> Chat on WhatsApp</a>
            </div>
          </div>

          <nav class="cols" aria-label="Footer">
            <div>
              <h4>Book</h4>
              <a routerLink="/packages">Health checkups</a>
              <a routerLink="/tests">Lab tests</a>
              <a routerLink="/packages" [queryParams]="{ for: 'women' }">Women's health</a>
              <a routerLink="/packages" [queryParams]="{ for: 'seniors' }">Senior citizens</a>
              <a routerLink="/tests" [queryParams]="{ condition: 'fever' }">Fever panels</a>
            </div>
            <div>
              <h4>Company</h4>
              <a routerLink="/about">About us</a>
              <a routerLink="/centres">Our centres</a>
              <a routerLink="/contact">Contact</a>
              <a routerLink="/faqs">FAQs</a>
            </div>
            <div>
              <h4>Account</h4>
              <a routerLink="/account/bookings">My bookings</a>
              <a routerLink="/account/reports">Download reports</a>
              <a routerLink="/account/family">Family members</a>
              <a routerLink="/cart">Cart</a>
            </div>
            <div>
              <h4>Cities</h4>
              @for (c of location.cities; track c.slug) {
                <a routerLink="/centres" [queryParams]="{ city: c.slug }">Lab tests in {{ c.name }}</a>
              }
            </div>
          </nav>
        </div>

        <div class="popular">
          <h4>Popular tests</h4>
          <p>
            @for (t of popular; track t.id; let last = $last) {
              <a [routerLink]="['/tests', t.slug]">{{ t.name }}</a>@if (!last) { <span aria-hidden="true">·</span> }
            }
          </p>
        </div>

        <div class="app">
          <div>
            <h3>Your reports, in your pocket.</h3>
            <p>Track your eMedic live, get reports on the go and manage family health in the {{ brand.name }} app.</p>
          </div>
          <div class="stores">
            <span class="store"><app-icon name="smartphone" [size]="20" /><span><small>Download on the</small>App Store</span></span>
            <span class="store"><app-icon name="smartphone" [size]="20" /><span><small>Get it on</small>Google Play</span></span>
          </div>
        </div>

        <div class="bottom">
          <p>© {{ year }} {{ brand.name }}. All rights reserved.</p>
          <p class="legal">
            <a routerLink="/privacy">Privacy</a>
            <a routerLink="/terms">Terms</a>
            <a routerLink="/faqs">Help</a>
          </p>
        </div>
      </div>
    </footer>
  `,
  styles: `
    footer {
      background: var(--teal-900); color: rgb(var(--on-ink-rgb) / 0.72);
      padding: 72px 0 calc(28px + var(--bottom-nav-h)); font-size: var(--fs-sm);
      background-image: radial-gradient(60% 50% at 100% 0%, rgb(var(--brand-rgb) / 0.35), transparent 70%);
    }
    @media (min-width: 960px) { footer { padding-bottom: 28px; } }
    .top { display: grid; gap: 48px; grid-template-columns: 1fr; }
    @media (min-width: 960px) { .top { grid-template-columns: 1.1fr 2fr; } }
    .tag { margin-top: 16px; font-family: var(--font-display); font-size: 1.25rem; color: var(--ivory); max-width: 28ch; line-height: 1.35; }
    .accr { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
    .accr span { display: inline-flex; gap: 6px; align-items: center; padding: 6px 12px; border-radius: 99px; border: 1px solid rgb(255 255 255 / 0.14); color: var(--teal-100); font-weight: 600; font-size: 12px; }
    .accr app-icon { color: var(--gold); }
    .contact { display: flex; flex-direction: column; gap: 10px; margin-top: 24px; }
    .contact a { display: inline-flex; align-items: center; gap: 10px; color: var(--teal-100); }
    .contact a:hover { color: var(--white); }
    .cols { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; }
    @media (min-width: 640px) { .cols { grid-template-columns: repeat(4, 1fr); } }
    .cols div { display: flex; flex-direction: column; gap: 10px; }
    h4 { font-family: var(--font-sans); font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--gold); margin-bottom: 6px; }
    .cols a:hover, .popular a:hover, .legal a:hover { color: var(--white); }
    .popular { margin-top: 56px; padding-top: 32px; border-top: 1px solid rgb(255 255 255 / 0.1); }
    .popular p { line-height: 2; }
    .popular span { margin: 0 8px; opacity: 0.4; }
    .app {
      margin-top: 40px; padding: 28px; border-radius: var(--r-lg); background: rgb(255 255 255 / 0.05); border: 1px solid rgb(255 255 255 / 0.08);
      display: flex; flex-wrap: wrap; gap: 20px; align-items: center; justify-content: space-between;
    }
    .app h3 { color: var(--ivory); font-size: var(--fs-xl); }
    .app p { margin-top: 6px; max-width: 52ch; }
    .stores { display: flex; gap: 12px; flex-wrap: wrap; }
    .store { display: inline-flex; align-items: center; gap: 10px; padding: 10px 18px; border-radius: 14px; background: var(--ivory); color: var(--ink); font-weight: 700; }
    .store span { display: flex; flex-direction: column; line-height: 1.15; }
    .store small { font-size: 10px; font-weight: 500; color: var(--muted); }
    .bottom { margin-top: 40px; padding-top: 24px; border-top: 1px solid rgb(255 255 255 / 0.1); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; }
    .legal { display: flex; gap: 20px; }
  `,
})
export class Footer {
  protected readonly brand = inject(BRAND);
  protected readonly location = inject(LocationService);
  protected readonly popular = TESTS.slice(0, 32);
  protected readonly year = new Date().getFullYear();
}
