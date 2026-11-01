import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { map, startWith, switchMap } from 'rxjs';
import { BRAND } from '../../core/config/brand';
import { CatalogItem, ItemKind } from '../../core/models/catalog.model';
import { CartService } from '../../core/services/cart.service';
import { CatalogService } from '../../core/services/catalog.service';
import { discountPercent } from '../../core/utils/pricing';
import { FAQS } from '../../data/mock/content';
import { AccordionItem } from '../../shared/components/accordion';
import { AddToCart } from '../../shared/components/add-to-cart';
import { Breadcrumb } from '../../shared/components/breadcrumb';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { ItemCard } from '../../shared/components/item-card';
import { Rating } from '../../shared/components/rating';
import { InrPipe, TatPipe } from '../../shared/pipes/format.pipes';

type LoadState = { loading: true } | { loading: false; item: CatalogItem | undefined };

@Component({
  selector: 'app-item-detail',
  imports: [RouterLink, Icon, AccordionItem, AddToCart, Breadcrumb, EmptyState, ItemCard, Rating, InrPipe, TatPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './item-detail.html',
  styleUrl: './item-detail.css',
})
export class ItemDetail {
  private readonly catalogService = inject(CatalogService);
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);
  protected readonly brand = inject(BRAND);

  /** Bound from the route (param + route data). */
  readonly slug = input.required<string>();
  readonly kind = input.required<ItemKind>();

  protected readonly state = toSignal(
    toObservable(computed(() => ({ slug: this.slug(), kind: this.kind() }))).pipe(
      switchMap(({ slug, kind }) =>
        this.catalogService.get(kind, slug).pipe(
          map((item): LoadState => ({ loading: false, item })),
          startWith<LoadState>({ loading: true }),
        ),
      ),
    ),
    { initialValue: { loading: true } as LoadState },
  );

  protected readonly item = computed(() => (this.state().loading ? undefined : (this.state() as { item?: CatalogItem }).item));
  protected readonly off = computed(() => (this.item() ? discountPercent(this.item()!.mrp, this.item()!.price) : 0));
  protected readonly related = computed(() => (this.item() ? this.catalogService.related(this.item()!) : []));
  protected readonly systems = computed(() =>
    this.catalogService.systems.filter((s) => this.item()?.systems.includes(s.slug)),
  );
  protected readonly faqs = FAQS.filter((f) => ['Collection', 'Reports', 'Booking'].includes(f.category))
    .slice(0, 5)
    .map((f) => ({ ...f, q: f.q.replace('{brand}', this.brand.name) }));

  protected readonly steps = [
    { icon: 'calendar', title: 'Book a slot', text: 'Choose home collection or a lab visit' },
    { icon: 'syringe', title: 'Sample collection', text: 'Single prick by a certified eMedic' },
    { icon: 'microscope', title: 'Lab processing', text: 'In our NABL-accredited labs' },
    { icon: 'report', title: 'Smart report', text: 'On WhatsApp, email & your account' },
  ];

  protected bookNow(item: CatalogItem): void {
    this.cart.add(item);
    this.router.navigateByUrl('/cart');
  }
}
