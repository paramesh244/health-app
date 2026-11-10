import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { CatalogItem, ItemKind } from '../../models/catalog.model';
import { relatedItems, searchItems } from '../../utils/catalog-query';
import { CatalogQuery, CatalogService } from '../catalog.service';
import { API_URL, toParams, undefinedOn404 } from './api';

/**
 * Catalog backed by the API. The whole catalog (it is small) is loaded once at startup so
 * the synchronous members work; listing, detail and the home shelves always ask the server.
 */
@Injectable()
export class HttpCatalogService extends CatalogService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/catalog`;

  private all: CatalogItem[] = [];
  private byId = new Map<string, CatalogItem>();

  tests: CatalogItem[] = [];
  packages: CatalogItem[] = [];

  async load(): Promise<void> {
    const items = await firstValueFrom(this.http.get<CatalogItem[]>(this.base));
    this.all = items;
    this.byId = new Map(items.map((i) => [i.id, i]));
    this.tests = items.filter((i) => i.kind === 'test');
    this.packages = items.filter((i) => i.kind === 'package');
  }

  getById(id: string): CatalogItem | undefined {
    return this.byId.get(id);
  }

  get(kind: ItemKind, slug: string): Observable<CatalogItem | undefined> {
    return undefinedOn404(this.http.get<CatalogItem>(`${this.base}/${kind}/${encodeURIComponent(slug)}`));
  }

  list(query: CatalogQuery = {}): Observable<CatalogItem[]> {
    return this.http.get<CatalogItem[]>(this.base, { params: toParams(query) });
  }

  featuredPackages(): Observable<CatalogItem[]> {
    return this.http.get<CatalogItem[]>(`${this.base}/featured`);
  }

  popularTests(): Observable<CatalogItem[]> {
    return this.http.get<CatalogItem[]>(`${this.base}/popular`);
  }

  seasonal(): Observable<CatalogItem[]> {
    return this.http.get<CatalogItem[]>(`${this.base}/seasonal`);
  }

  related(item: CatalogItem, limit = 4): CatalogItem[] {
    return relatedItems(this.all, item, limit);
  }

  search(q: string, limit = 8): CatalogItem[] {
    return searchItems(this.all, q, limit);
  }
}
