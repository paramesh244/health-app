import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { map, startWith, switchMap } from 'rxjs';
import { Audience, ItemKind, SortKey } from '../../core/models/catalog.model';
import { CatalogQuery, CatalogService } from '../../core/services/catalog.service';
import { Breadcrumb, Crumb } from '../../shared/components/breadcrumb';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { ItemCard } from '../../shared/components/item-card';
import { Modal } from '../../shared/components/modal';
import { SkeletonCards } from '../../shared/components/skeleton-card';
import { InrPipe } from '../../shared/pipes/format.pipes';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'popular', label: 'Most popular' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
  { key: 'discount', label: 'Biggest savings' },
  { key: 'tat', label: 'Fastest reports' },
];

const PRICE_STEPS = [500, 1000, 2000, 5000];

@Component({
  selector: 'app-catalog-list',
  imports: [RouterLink, NgTemplateOutlet, Icon, ItemCard, SkeletonCards, EmptyState, Modal, Breadcrumb, InrPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalog-list.html',
  styleUrl: './catalog-list.css',
})
export class CatalogList {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly catalog = inject(CatalogService);

  protected readonly kind: ItemKind = this.route.snapshot.data['kind'];
  protected readonly isPackages = this.kind === 'package';
  protected readonly sorts = SORTS;
  protected readonly priceSteps = PRICE_STEPS;
  protected readonly filtersOpen = signal(false);

  protected readonly query = toSignal(this.route.queryParamMap.pipe(map((p) => this.toQuery(p))), { requireSync: true });

  protected readonly results = toSignal(
    this.route.queryParamMap.pipe(switchMap((p) => this.catalog.list(this.toQuery(p)).pipe(startWith(undefined)))),
  );

  protected readonly activeSystem = computed(() => this.catalog.systems.find((s) => s.slug === this.query().system));
  protected readonly activeCondition = computed(() => this.catalog.conditions.find((c) => c.slug === this.query().condition));
  protected readonly activeAudience = computed(() => this.catalog.audiences.find((a) => a.slug === this.query().audience));

  protected readonly title = computed(() => {
    if (this.activeCondition()) return `Tests for ${this.activeCondition()!.name.toLowerCase()}`;
    if (this.activeSystem()) return `${this.activeSystem()!.name} tests`;
    if (this.activeAudience()) return `Checkups for ${this.activeAudience()!.name.toLowerCase()}`;
    return this.isPackages ? 'Health checkups' : 'All lab tests';
  });

  protected readonly crumbs = computed<Crumb[]>(() => {
    const section = this.isPackages ? 'Health checkups' : 'Lab tests';
    const base: Crumb[] = [{ label: 'Home', link: '/' }, { label: section, link: this.isPackages ? '/packages' : '/tests' }];
    return this.title() === section ? base : [...base, { label: this.title() }];
  });

  protected readonly activeCount = computed(() => {
    const q = this.query();
    return [q.system, q.condition, q.maxPrice, q.noFasting, q.fastReports, this.isPackages ? null : q.audience].filter(Boolean).length;
  });

  private toQuery(p: ParamMap): CatalogQuery {
    return {
      kind: this.kind,
      system: p.get('system'),
      condition: p.get('condition'),
      audience: p.get('for') as Audience | null,
      maxPrice: p.get('max') ? Number(p.get('max')) : null,
      noFasting: p.get('nofast') === '1',
      fastReports: p.get('fast') === '1',
      sort: (p.get('sort') as SortKey) ?? 'popular',
    };
  }

  protected set(params: Record<string, string | number | null>): void {
    this.router.navigate([], { queryParams: params, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected toggle(key: 'system' | 'condition' | 'for', value: string): void {
    const current = key === 'for' ? this.query().audience : this.query()[key];
    this.set({ [key]: current === value ? null : value });
  }

  protected reset(): void {
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }
}
