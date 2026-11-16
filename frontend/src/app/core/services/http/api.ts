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

/** An Error from an API call: the user-facing message plus the HTTP status and the server's reason code. */
export interface ApiFailure extends Error {
  status?: number;
  /** Machine-readable reason from the backend, e.g. SLOT_FULL, PRICE_CHANGED, TOO_LATE. */
  code?: string;
}

/** A user-facing message for an API error: the first field error, else the server's message. */
export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return "Can't reach the server. Check your connection and try again.";
    const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | null;
    const field = body?.fieldErrors ? Object.values(body.fieldErrors)[0] : undefined;
    return field || body?.message || 'Something went wrong. Please try again.';
  }
  return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
}

/** Rethrows API errors as `Error(message)` (the shape mock services throw), with `status` and `code` attached. */
export function friendlyErrors<T>(source: Observable<T>): Observable<T> {
  return source.pipe(
    catchError((err: unknown) => {
      const failure: ApiFailure = new Error(apiErrorMessage(err));
      if (err instanceof HttpErrorResponse) {
        failure.status = err.status;
        failure.code = (err.error as { code?: string } | null)?.code;
      }
      return throwError(() => failure);
    }),
  );
}
