import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { CatalogItem, ItemKind } from '../../models/catalog.model';
import { TESTS } from '../../../data/mock/tests';
import { PACKAGES } from '../../../data/mock/packages';
import { filterItems, relatedItems, searchItems } from '../../utils/catalog-query';
import { CatalogQuery, CatalogService } from '../catalog.service';

const LATENCY = 420;

/** Mock catalog (IS_MOCK=true): in-memory data with simulated latency. */
@Injectable()
export class MockCatalogService extends CatalogService {
  private readonly all: CatalogItem[] = [...PACKAGES, ...TESTS];
  private readonly byId = new Map(this.all.map((i) => [i.id, i]));

  readonly tests = TESTS;
  readonly packages = PACKAGES;

  load(): Promise<void> {
    return Promise.resolve();
  }

  getById(id: string): CatalogItem | undefined {
    return this.byId.get(id);
  }

  get(kind: ItemKind, slug: string): Observable<CatalogItem | undefined> {
    return of(this.all.find((i) => i.kind === kind && i.slug === slug)).pipe(delay(LATENCY));
  }

  list(query: CatalogQuery = {}): Observable<CatalogItem[]> {
    return of(filterItems(this.all, query)).pipe(delay(LATENCY));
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
    return relatedItems(this.all, item, limit);
  }

  search(q: string, limit = 8): CatalogItem[] {
    return searchItems(this.all, q, limit);
  }
}
