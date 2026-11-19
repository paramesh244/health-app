import { DestroyRef, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { apiErrorMessage } from '../../core/services/http/api';

/**
 * Loading state for one API read: `data`, `loading`, `error`, and `load()` to (re)fetch. A newer load cancels the
 * previous one. Call in an injection context.
 */
export function loadable<T>(fetch: () => Observable<T>) {
  const data = signal<T | undefined>(undefined);
  const loading = signal(false);
  const error = signal('');
  let sub: Subscription | undefined;
  inject(DestroyRef).onDestroy(() => sub?.unsubscribe());
  const load = () => {
    sub?.unsubscribe();
    loading.set(true);
    error.set('');
    sub = fetch().subscribe({
      next: (v) => {
        data.set(v);
        loading.set(false);
      },
      error: (e) => {
        error.set(apiErrorMessage(e));
        loading.set(false);
      },
    });
  };
  return { data, loading, error, load };
}
