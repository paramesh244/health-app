import { CatalogItem } from '../models/catalog.model';
import type { CatalogQuery } from '../services/catalog.service';
import { discountPercent } from './pricing';

/**
 * Pure catalog search/filter rules. Used by the mock CatalogService, and by the HTTP one for the
 * instant (synchronous) typeahead and "related" lists. The backend's CatalogService implements the
 * same rules, so mock and API mode rank results identically.
 */

const score = (item: CatalogItem, term: string): number => {
  const name = item.name.toLowerCase();
  if (name.startsWith(term)) return 100;
  if (name.split(/[\s(—-]+/).some((w) => w.startsWith(term))) return 80;
  if (name.includes(term)) return 60;
  if (item.systems.some((s) => s.includes(term)) || item.conditions.some((c) => c.includes(term))) return 40;
  if (item.groups.some((g) => g.parameters.some((p) => p.toLowerCase().includes(term)))) return 20;
  return 0;
};

/** Ranked search: name prefix > word prefix > name contains > system/condition > parameter. */
export function searchItems(all: CatalogItem[], q: string, limit = 8): CatalogItem[] {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  return all
    .map((item) => ({ item, score: score(item, term) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.item.bookings ?? 0) - (a.item.bookings ?? 0))
    .slice(0, limit)
    .map((x) => x.item);
}

/** Other items sharing a body system, most booked first. */
export function relatedItems(all: CatalogItem[], item: CatalogItem, limit = 4): CatalogItem[] {
  return all
    .filter((i) => i.id !== item.id && i.systems.some((s) => item.systems.includes(s)))
    .sort((a, b) => (b.bookings ?? 0) - (a.bookings ?? 0))
    .slice(0, limit);
}

export function filterItems(all: CatalogItem[], q: CatalogQuery): CatalogItem[] {
  let items = q.q ? searchItems(all, q.q, 100) : [...all];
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
