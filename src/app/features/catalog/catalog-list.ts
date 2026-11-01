import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { map, startWith, switchMap } from 'rxjs';
import { Audience, ItemKind, SortKey } from '../../core/models/catalog.model';
import { CatalogQuery, CatalogService } from '../../core/services/catalog.service';
import { PACKAGES } from '../../data/mock/packages';
import { TESTS } from '../../data/mock/tests';
import { Breadcrumb, Crumb } from '../../shared/components/breadcrumb';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { ItemCard } from '../../shared/components/item-card';
import { SkeletonCards } from '../../shared/components/skeleton-card';

@Component({
  selector: 'app-catalog-list',
  imports: [RouterLink, Icon, ItemCard, SkeletonCards, EmptyState, Breadcrumb],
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

  protected readonly query = toSignal(this.route.queryParamMap.pipe(map((p) => this.toQuery(p))), { requireSync: true });

  protected readonly results = toSignal(
    this.route.queryParamMap.pipe(switchMap((p) => this.catalog.list(this.toQuery(p)).pipe(startWith(undefined)))),
  );

  protected readonly activeSystem = computed(() => this.catalog.systems.find((s) => s.slug === this.query().system));
  protected readonly activeCondition = computed(() => this.catalog.conditions.find((c) => c.slug === this.query().condition));
  protected readonly activeAudience = computed(() => this.catalog.audiences.find((a) => a.slug === this.query().audience));

  /** Category tabs: body systems for tests, audiences for checkups. A null slug is "All". */
  protected readonly tabs = this.buildTabs();
  protected readonly activeTab = computed(() => (this.isPackages ? this.query().audience : this.query().system) ?? null);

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

  private buildTabs(): { slug: string | null; name: string; count: number }[] {
    const items = this.isPackages ? PACKAGES : TESTS;
    const groups = this.isPackages
      ? this.catalog.audiences.map((a) => ({ ...a, count: items.filter((i) => i.audience.includes(a.slug)).length }))
      : this.catalog.systems.map((s) => ({ ...s, count: items.filter((i) => i.systems.includes(s.slug)).length }));
    return [
      { slug: null, name: 'All', count: items.length },
      ...groups.map((g) => ({ slug: g.slug, name: g.name, count: g.count })),
    ];
  }

  protected pick(slug: string | null): void {
    const key = this.isPackages ? 'for' : 'system';
    if (slug === null) this.set({ [key]: null });
    else this.toggle(key, slug);
  }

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
