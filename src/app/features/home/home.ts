import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { BRAND } from '../../core/config/brand';
import { CatalogService } from '../../core/services/catalog.service';
import { LocationService } from '../../core/services/location.service';
import { UiService } from '../../core/services/ui.service';
import { CENTRES } from '../../data/mock/cities-centres';
import { FAQS, TESTIMONIALS } from '../../data/mock/content';
import { AccordionItem } from '../../shared/components/accordion';
import { Icon } from '../../shared/components/icon';
import { ItemCard } from '../../shared/components/item-card';
import { Rating } from '../../shared/components/rating';
import { SkeletonCards } from '../../shared/components/skeleton-card';
import { InrPipe } from '../../shared/pipes/format.pipes';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, ItemCard, SkeletonCards, AccordionItem, Rating, InrPipe],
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

  protected readonly mode = signal<'home' | 'lab'>('home');
  protected readonly featured = toSignal(this.catalog.featuredPackages());
  protected readonly popular = toSignal(this.catalog.popularTests());
  protected readonly seasonal = toSignal(this.catalog.seasonal());

  protected readonly testimonials = TESTIMONIALS;
  protected readonly faqs = FAQS.slice(0, 6).map((f) => ({ ...f, q: f.q.replace('{brand}', this.brand.name) }));
  protected readonly centreCount = CENTRES.length;
  protected readonly quick = ['Full body checkup', 'Thyroid', 'Vitamin D', 'Diabetes'];

  protected readonly steps = [
    { icon: 'calendar', title: 'Book in 60 seconds', text: 'Pick tests or a checkup, add family members and choose a slot that suits you.' },
    { icon: 'scooter', title: 'eMedic at your door', text: 'A certified eMedic arrives in as little as 60 minutes with a sealed, single-use kit.' },
    { icon: 'microscope', title: 'Processed in our own labs', text: 'Samples travel in a temperature-controlled chain to our NABL-accredited labs.' },
    { icon: 'report', title: 'Smart digital reports', text: 'Doctor-verified reports on WhatsApp and email — with out-of-range values highlighted.' },
  ];

  protected readonly reasons = [
    { icon: 'bolt', title: 'Reports in 6 hours', text: 'The fastest turnaround on routine tests, so you never wait for answers.' },
    { icon: 'syringe', title: 'Single, painless prick', text: 'eMedics with 100+ hours of training. All tests from one draw.' },
    { icon: 'shield-check', title: 'Own accredited labs', text: 'NABL, ISO 15189 and ICMR approved — no outsourcing, ever.' },
    { icon: 'users', title: 'One visit, whole family', text: 'Assign different tests to each member in a single booking.' },
    { icon: 'tag', title: 'Transparent pricing', text: 'Up to 75% below MRP and no hidden charges at checkout.' },
    { icon: 'doctor', title: 'Free doctor consult', text: 'Talk to a physician about abnormal values at no extra cost.' },
  ];

  protected search(q: string): void {
    const term = q.trim();
    if (term) this.router.navigate(['/search'], { queryParams: { q: term } });
    else this.ui.openSearch();
  }
}
