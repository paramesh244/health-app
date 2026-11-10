import { Observable } from 'rxjs';
import { AUDIENCES, BODY_SYSTEMS, HEALTH_CONDITIONS } from '../config/categories';
import { Audience, CatalogItem, ItemKind, SortKey } from '../models/catalog.model';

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

/**
 * Catalog API used by components. Two implementations, chosen by IS_MOCK (see provideDataServices):
 * MockCatalogService (in-memory mock data) and HttpCatalogService (Spring Boot backend).
 *
 * The synchronous members (tests/packages, getById, related, search) are served from data that `load()`
 * fetches once, before the app renders. Browse categories are static app config, the same in both modes.
 */
export abstract class CatalogService {
  readonly systems = BODY_SYSTEMS;
  readonly conditions = HEALTH_CONDITIONS;
  readonly audiences = AUDIENCES;
  /** Every bookable test / package, in catalog order. */
  abstract readonly tests: CatalogItem[];
  abstract readonly packages: CatalogItem[];

  /** Loads reference data; called once by the app initializer. */
  abstract load(): Promise<void>;

  /** Synchronous lookup for cart/booking hydration. */
  abstract getById(id: string): CatalogItem | undefined;
  abstract get(kind: ItemKind, slug: string): Observable<CatalogItem | undefined>;
  abstract list(query?: CatalogQuery): Observable<CatalogItem[]>;
  abstract featuredPackages(): Observable<CatalogItem[]>;
  abstract popularTests(): Observable<CatalogItem[]>;
  abstract seasonal(): Observable<CatalogItem[]>;
  abstract related(item: CatalogItem, limit?: number): CatalogItem[];
  /** Instant, ranked search for the typeahead. */
  abstract search(q: string, limit?: number): CatalogItem[];
}
