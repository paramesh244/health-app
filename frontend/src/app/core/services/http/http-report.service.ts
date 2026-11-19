import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, catchError, filter, firstValueFrom, of, tap } from 'rxjs';
import { LabReport } from '../../models/report.model';
import { AuthService } from '../auth.service';
import { ReportService } from '../report.service';
import { API_URL, friendlyErrors, undefinedOn404 } from './api';

const BASE = `${API_URL}/me/reports`;

/**
 * Published reports from the backend. Loaded for the signed-in user and refreshed whenever an account page opens,
 * so reports published since (booking turned report-ready) show up without a reload.
 */
@Injectable()
export class HttpReportService extends ReportService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly items = signal<LabReport[]>([]);
  private loadedFor: string | null = null;
  readonly reports = this.items.asReadonly();

  constructor() {
    super();
    effect(() => {
      const userId = this.auth.user()?.id ?? null;
      untracked(() => void this.loadFor(userId));
    });
    const sub = inject(Router)
      .events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        if (/^\/account\b/.test(e.urlAfterRedirects) && this.auth.user()) void this.refresh();
      });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  load(): Promise<void> {
    return this.loadFor(this.auth.user()?.id ?? null);
  }

  get(id: string): Observable<LabReport | undefined> {
    const cached = this.items().find((r) => r.id === id);
    if (cached) return of(cached);
    return this.http.get<LabReport>(`${BASE}/${encodeURIComponent(id)}`).pipe(
      undefinedOn404,
      tap((r) => {
        if (r) this.items.update((list) => (list.some((x) => x.id === r.id) ? list : [r, ...list]));
      }),
      catchError((err: unknown) => {
        console.error('[api] Could not load report', err);
        return of(undefined);
      }),
    );
  }

  /** Fetched with the auth interceptor's bearer token, so it can't be a plain link. */
  pdf(report: LabReport): Observable<Blob> {
    return this.http.get(`${BASE}/${encodeURIComponent(report.id)}/file`, { responseType: 'blob' }).pipe(friendlyErrors);
  }

  private async loadFor(userId: string | null): Promise<void> {
    if (userId === this.loadedFor) return;
    this.loadedFor = userId;
    this.items.set([]);
    if (userId) await this.refresh();
  }

  private async refresh(): Promise<void> {
    const userId = this.loadedFor;
    try {
      const list = await firstValueFrom(this.http.get<LabReport[]>(BASE));
      if (this.loadedFor === userId) this.items.set(list);
    } catch (err) {
      console.error('[api] Could not load reports', err);
    }
  }
}
