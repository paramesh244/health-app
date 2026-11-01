import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BRAND } from '../../core/config/brand';
import { STATIC_PAGES } from '../../data/mock/content';
import { Icon } from '../../shared/components/icon';

@Component({
  selector: 'app-static-page',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (content(); as c) {
      <article class="container page narrow">
        <p class="eyebrow">{{ c.eyebrow }}</p>
        <h1>{{ c.title }}</h1>
        @for (b of c.body; track $index; let first = $first) {
          @if (b.h) { <h2>{{ b.h }}</h2> }
          <p [class.lead]="first && !b.h">{{ fill(b.p) }}</p>
        }
        @if (page() === 'contact') {
          <div class="ctas">
            <a class="btn btn--teal" [href]="brand.whatsappUrl()" target="_blank" rel="noopener"><app-icon name="whatsapp" [size]="18" /> WhatsApp us</a>
            <a class="btn btn--ghost" [href]="'mailto:' + brand.supportEmail"><app-icon name="mail" [size]="18" /> Email</a>
          </div>
        } @else if (page() === 'about') {
          <div class="ctas"><a routerLink="/packages" class="btn">Explore checkups <app-icon name="arrow-right" [size]="16" /></a></div>
        }
      </article>
    }
  `,
  styles: `
    .narrow { max-width: 760px; }
    h1 { font-size: var(--fs-3xl); margin: 12px 0 28px; }
    h2 { font-size: var(--fs-xl); margin: 36px 0 10px; }
    p { color: var(--text-2); font-size: var(--fs-md); line-height: 1.7; }
    .lead { font-family: var(--font-display); font-size: var(--fs-lg); color: var(--ink); line-height: 1.5; }
    .ctas { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 36px; }
  `,
})
export class StaticPage {
  protected readonly brand = inject(BRAND);
  readonly page = input.required<string>();
  protected readonly content = computed(() => STATIC_PAGES[this.page()]);

  protected fill(text: string): string {
    return text
      .replaceAll('{brand}', this.brand.name)
      .replaceAll('{phone}', this.brand.supportPhone)
      .replaceAll('{email}', this.brand.supportEmail);
  }
}
