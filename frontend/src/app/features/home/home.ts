import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { BRAND } from '../../core/config/brand';
import { CatalogService } from '../../core/services/catalog.service';
import { LocationService } from '../../core/services/location.service';
import { UiService } from '../../core/services/ui.service';
import { FAQS, TESTIMONIALS } from '../../data/mock/content';
import { MEDIA } from '../../data/mock/media';
import { AccordionItem } from '../../shared/components/accordion';
import { Icon } from '../../shared/components/icon';
import { ItemCard } from '../../shared/components/item-card';
import { PhotoImg } from '../../shared/components/photo';
import { Rating } from '../../shared/components/rating';
import { SkeletonCards } from '../../shared/components/skeleton-card';
import { InrPipe } from '../../shared/pipes/format.pipes';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, ItemCard, SkeletonCards, AccordionItem, Rating, PhotoImg, InrPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly brand = inject(BRAND);
  protected readonly catalog = inject(CatalogService);
  protected readonly location = inject(LocationService);
  protected readonly ui = inject(UiService);
  private readonly router = inject(Router);

  protected readonly media = MEDIA;
  protected readonly mode = signal<'home' | 'lab'>('home');
  protected readonly featured = toSignal(this.catalog.featuredPackages());
  protected readonly popular = toSignal(this.catalog.popularTests());
  protected readonly seasonal = toSignal(this.catalog.seasonal());

  protected readonly audiences = this.catalog.audiences.map((a) => {
    const packages = this.catalog.packages.filter((p) => p.audience.includes(a.slug));
    return {
      ...a,
      photo: MEDIA.audience[a.slug],
      count: packages.length,
      /** Cheapest checkup for this audience; null hides the "From ₹X" label. */
      startingAt: packages.length ? Math.min(...packages.map((p) => p.price)) : null,
    };
  });

  /** Registered with UiService so the header can dock it into the navbar on scroll. */
  private readonly heroSearch = viewChild.required<ElementRef<HTMLElement>>('heroSearch');
  /** The animated search hint, typed and erased one character at a time. */
  protected readonly typed = signal('');
  private readonly hints = ['full body checkup', 'thyroid profile', 'Vitamin D', 'HbA1c for diabetes', 'dengue test', 'lipid profile'];
  protected readonly testimonials = TESTIMONIALS.map((t, i) => ({ ...t, photo: MEDIA.people[i % MEDIA.people.length] }));
  protected readonly faqs = FAQS.slice(0, 6).map((f) => ({ ...f, q: f.q.replace('{brand}', this.brand.name) }));
  protected readonly centreCount = this.location.allCentres.length;
  protected readonly quick = ['Full body checkup', 'Thyroid', 'Vitamin D', 'Diabetes'];

  protected readonly trust = [
    { icon: 'award', title: 'Own NABL-accredited labs', text: 'Nothing is outsourced' },
    { icon: 'users', title: '1M+ families served', text: 'Across six cities' },
    { icon: 'bolt', title: 'eMedic within 60 minutes', text: 'Express slots, every day' },
    { icon: 'report', title: 'Reports in 6 hours', text: 'Verified by a pathologist' },
  ];

  protected readonly steps = [
    { title: 'Book in a minute', text: 'Pick a checkup or tests, add family members, and choose a slot from 6 AM to 9 PM.' },
    { title: 'An eMedic comes to you', text: 'A trained eMedic arrives with a sealed, single-use kit and draws everything in one prick.' },
    { title: 'Processed in our own labs', text: 'Samples travel cold-chained to our accredited labs, the same day.' },
    { title: 'Reports on your phone', text: 'Doctor-verified reports arrive on WhatsApp and email, with anything unusual flagged.' },
  ];

  protected readonly reasons = [
    { icon: 'syringe', title: 'One painless prick', text: 'eMedics train for 100+ hours before their first visit.' },
    { icon: 'users', title: 'The whole family, one visit', text: 'Assign different tests to each person in a single booking.' },
    { icon: 'tag', title: 'The price you see', text: 'Up to 75% below MRP, with no fees added at checkout.' },
    { icon: 'doctor', title: 'A doctor to talk it through', text: 'Free physician consult when something is out of range.' },
  ];

  protected readonly reportPreview = [
    { name: 'Haemoglobin', pos: 58, flag: 'normal', value: '14.6 g/dL' },
    { name: 'Vitamin D', pos: 16, flag: 'low', value: '17 ng/mL' },
    { name: 'HbA1c', pos: 52, flag: 'normal', value: '5.4 %' },
    { name: 'LDL cholesterol', pos: 84, flag: 'high', value: '134 mg/dL' },
  ];

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => this.ui.heroSearch.set(this.heroSearch().nativeElement));
    destroyRef.onDestroy(() => this.ui.heroSearch.set(null));
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.typed.set(this.hints[0]);
        return;
      }
      let timer: ReturnType<typeof setTimeout>;
      let hint = 0;
      let length = 0;
      let deleting = false;
      const tick = () => {
        const word = this.hints[hint];
        length += deleting ? -1 : 1;
        this.typed.set(word.slice(0, length));
        let delay = deleting ? 38 : 85;
        if (!deleting && length === word.length) {
          deleting = true;
          delay = 1600;
        } else if (deleting && length === 0) {
          deleting = false;
          hint = (hint + 1) % this.hints.length;
          delay = 380;
        }
        timer = setTimeout(tick, delay);
      };
      timer = setTimeout(tick, 900);
      destroyRef.onDestroy(() => clearTimeout(timer));
    });
  }

  protected search(q: string): void {
    const term = q.trim();
    if (term) this.router.navigate(['/search'], { queryParams: { q: term } });
    else this.ui.openSearch();
  }
}
