import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { Audience, CatalogItem, ItemKind, SortKey } from '../models/catalog.model';
import { TESTS } from '../../data/mock/tests';
import { PACKAGES } from '../../data/mock/packages';
import { AUDIENCES, BODY_SYSTEMS, HEALTH_CONDITIONS } from '../../data/mock/categories';
import { discountPercent } from '../utils/pricing';

export interface CatalogQuery {
  kind?: ItemKind;
  q?: string;
  system?: string | null;
  condition?: string | null;
  audience?: Audience | null;
  maxPrice?: number | null;
  noFasting?: boolean;
  fastReports?: boolean;
  sort?: SortKey;
}

const LATENCY = 420;

/**
 * Mock catalog API. Methods return Observables with simulated latency so a real
 * HTTP backend can replace this service without touching components.
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly all: CatalogItem[] = [...PACKAGES, ...TESTS];
  private readonly byId = new Map(this.all.map((i) => [i.id, i]));

  readonly systems = BODY_SYSTEMS;
  readonly conditions = HEALTH_CONDITIONS;
  readonly audiences = AUDIENCES;

  /** Synchronous lookup for cart/booking hydration. */
  getById(id: string): CatalogItem | undefined {
    return this.byId.get(id);
  }

  get(kind: ItemKind, slug: string): Observable<CatalogItem | undefined> {
    return of(this.all.find((i) => i.kind === kind && i.slug === slug)).pipe(delay(LATENCY));
  }

  list(query: CatalogQuery = {}): Observable<CatalogItem[]> {
    return of(this.filter(query)).pipe(delay(LATENCY));
  }

  featuredPackages(): Observable<CatalogItem[]> {
    return of(PACKAGES.filter((p) => p.featured)).pipe(delay(LATENCY));
  }

  popularTests(): Observable<CatalogItem[]> {
    return of(TESTS.filter((t) => t.popular)).pipe(delay(LATENCY));
  }

  seasonal(): Observable<CatalogItem[]> {
    return of(this.all.filter((i) => i.seasonal)).pipe(delay(LATENCY));
  }

  related(item: CatalogItem, limit = 4): CatalogItem[] {
    return this.all
      .filter((i) => i.id !== item.id && i.systems.some((s) => item.systems.includes(s)))
      .sort((a, b) => (b.bookings ?? 0) - (a.bookings ?? 0))
      .slice(0, limit);
  }

  /** Instant, ranked search for the typeahead. */
  search(q: string, limit = 8): CatalogItem[] {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const scored = this.all
      .map((item) => ({ item, score: this.score(item, term) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || (b.item.bookings ?? 0) - (a.item.bookings ?? 0));
    return scored.slice(0, limit).map((x) => x.item);
  }

  private score(item: CatalogItem, term: string): number {
    const name = item.name.toLowerCase();
    if (name.startsWith(term)) return 100;
    if (name.split(/[\s(—-]+/).some((w) => w.startsWith(term))) return 80;
    if (name.includes(term)) return 60;
    if (item.systems.some((s) => s.includes(term)) || item.conditions.some((c) => c.includes(term))) return 40;
    if (item.groups.some((g) => g.parameters.some((p) => p.toLowerCase().includes(term)))) return 20;
    return 0;
  }

  private filter(q: CatalogQuery): CatalogItem[] {
    let items = q.q ? this.search(q.q, 100) : [...this.all];
    if (q.kind) items = items.filter((i) => i.kind === q.kind);
    if (q.system) items = items.filter((i) => i.systems.includes(q.system!));
    if (q.condition) items = items.filter((i) => i.conditions.includes(q.condition!));
    if (q.audience) items = items.filter((i) => i.audience.includes(q.audience!));
    if (q.maxPrice) items = items.filter((i) => i.price <= q.maxPrice!);
    if (q.noFasting) items = items.filter((i) => i.fastingHours === 0);
    if (q.fastReports) items = items.filter((i) => i.tatHours <= 8);

    switch (q.sort) {
      case 'price-asc':
        return items.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return items.sort((a, b) => b.price - a.price);
      case 'tat':
        return items.sort((a, b) => a.tatHours - b.tatHours);
      case 'discount':
        return items.sort((a, b) => discountPercent(b.mrp, b.price) - discountPercent(a.mrp, a.price));
      case 'popular':
        return items.sort((a, b) => (b.bookings ?? 0) - (a.bookings ?? 0));
      default:
        return items;
    }
  }
}
