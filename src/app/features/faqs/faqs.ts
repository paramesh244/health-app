import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { BRAND } from '../../core/config/brand';
import { Faq } from '../../core/models/catalog.model';
import { FAQS } from '../../data/mock/content';
import { AccordionItem } from '../../shared/components/accordion';
import { Icon } from '../../shared/components/icon';

const CATEGORIES: (Faq['category'] | 'All')[] = ['All', 'Booking', 'Collection', 'Reports', 'Payments', 'General'];

@Component({
  selector: 'app-faqs',
  imports: [AccordionItem, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page narrow">
      <p class="eyebrow">Help centre</p>
      <h1 class="page-title">How can we help?</h1>
      <div class="search">
        <app-icon name="search" [size]="20" />
        <input placeholder="Search questions" [value]="q()" (input)="q.set($any($event.target).value)" aria-label="Search FAQs" />
      </div>
      <div class="tabs">
        @for (c of categories; track c) {
          <button type="button" class="chip" [attr.aria-pressed]="cat() === c" (click)="cat.set(c)">{{ c }}</button>
        }
      </div>
      <div class="list">
        @for (f of list(); track f.q) {
          <app-accordion-item [heading]="f.q" [meta]="f.category">{{ f.a }}</app-accordion-item>
        } @empty {
          <p class="muted">No questions match. Try different words, or reach out below.</p>
        }
      </div>
      <div class="contact">
        <div>
          <h2>Still have questions?</h2>
          <p class="muted">Our care team replies in under 5 minutes, 6 AM – 10 PM.</p>
        </div>
        <div class="ctas">
          <a class="btn btn--teal" [href]="brand.whatsappUrl('Hi! I have a question.')" target="_blank" rel="noopener"><app-icon name="whatsapp" [size]="18" /> WhatsApp</a>
          <a class="btn btn--ghost" [href]="'tel:' + brand.supportPhone.replace(' ', '')"><app-icon name="phone" [size]="18" /> {{ brand.supportPhone }}</a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .narrow { max-width: 860px; }
    .search { display: flex; align-items: center; gap: 12px; margin: 24px 0 16px; padding: 0 20px; height: 56px; border-radius: var(--r-pill); background: var(--white); border: 1.5px solid var(--line); box-shadow: var(--sh-1); }
    .search:focus-within { border-color: var(--teal-600); box-shadow: var(--sh-ring); }
    .search app-icon { color: var(--teal-600); }
    .search input { flex: 1; border: 0; outline: 0; background: none; font-size: var(--fs-md); }
    .tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .contact { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 20px; margin-top: 48px; padding: 28px; border-radius: var(--r-lg); background: var(--sand); }
    .contact h2 { font-size: var(--fs-xl); }
    .ctas { display: flex; gap: 10px; flex-wrap: wrap; }
  `,
})
export class Faqs {
  protected readonly brand = inject(BRAND);
  protected readonly categories = CATEGORIES;
  protected readonly cat = signal<(typeof CATEGORIES)[number]>('All');
  protected readonly q = signal('');
  private readonly faqs = FAQS.map((f) => ({ ...f, q: f.q.replace('{brand}', this.brand.name) }));
  protected readonly list = computed(() => {
    const term = this.q().trim().toLowerCase();
    return this.faqs.filter(
      (f) => (this.cat() === 'All' || f.category === this.cat()) && (!term || `${f.q} ${f.a}`.toLowerCase().includes(term)),
    );
  });
}
