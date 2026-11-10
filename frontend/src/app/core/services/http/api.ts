import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';

/** Base URL of the backend API, e.g. http://localhost:8080/api (from API_URL in .env). */
export const API_URL = environment.apiUrl;

/** Builds query params, skipping null/undefined/''/false so the URL only carries active filters. */
export function toParams(query: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '' || value === false) continue;
    params = params.set(key, String(value));
  }
  return params;
}

/** Maps a 404 to `undefined` (the mock services' "not found"), rethrowing anything else. */
export function undefinedOn404<T>(source: Observable<T>): Observable<T | undefined> {
  return source.pipe(
    catchError((err: unknown) => (err instanceof HttpErrorResponse && err.status === 404 ? of(undefined) : throwError(() => err))),
  );
}
