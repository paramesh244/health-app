import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { Icon } from '../../shared/components/icon';
import { InrPipe } from '../../shared/pipes/format.pipes';
import { StaffApi } from '../data/staff-api';
import { Pager } from '../ui/pager';
import { loadable } from '../ui/load';

/** SUPER_ADMIN: every test and package, including inactive ones. */
@Component({
  selector: 'st-catalog',
  imports: [FormsModule, RouterLink, DatePipe, InrPipe, Icon, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head">
      <div><h1>Catalog</h1><p>Tests and packages customers can book. Price changes apply to new bookings only.</p></div>
      <div class="st-actions"><a routerLink="new" class="btn btn--sm"><app-icon name="plus" [size]="16" /> New item</a></div>
    </div>
    <div class="st-filters">
      <input class="input grow" type="search" placeholder="Name or slug" [ngModel]="q()" (ngModelChange)="typed$.next($event)" aria-label="Search catalog" />
      <select class="select" [ngModel]="kind()" (ngModelChange)="kind.set($event); reload()" aria-label="Kind">
        <option value="">Tests & packages</option><option value="test">Tests</option><option value="package">Packages</option>
      </select>
      <select class="select" [ngModel]="active()" (ngModelChange)="active.set($event); reload()" aria-label="Status">
        <option value="">Active & inactive</option><option value="true">Active</option><option value="false">Inactive</option>
      </select>
    </div>
    @if (list.error()) { <p class="st-error">{{ list.error() }}</p> }
    <div class="st-table-wrap">
      <table class="st-table">
        <thead><tr><th>Item</th><th>Kind</th><th class="num">Price</th><th class="num">MRP</th><th class="num">Params</th><th class="num">Report in</th><th>Status</th><th>Updated</th></tr></thead>
        <tbody>
          @for (r of list.data()?.items ?? []; track r.item.id) {
            <tr class="st-link" [class.st-off]="!r.active" (click)="open(r.item.id)">
              <td><a class="strong" [routerLink]="r.item.id" (click)="$event.stopPropagation()">{{ r.item.name }}</a><span class="st-sub st-mono">{{ r.item.id }}</span></td>
              <td>{{ r.item.kind === 'test' ? 'Test' : 'Package' }}</td>
              <td class="num">{{ r.item.price | inr }}</td>
              <td class="num">{{ r.item.mrp | inr }}</td>
              <td class="num">{{ r.item.parameterCount }}</td>
              <td class="num">{{ r.item.tatHours }}h</td>
              <td><span class="st-pill" [class.on]="r.active" [class.off]="!r.active">{{ r.active ? 'Active' : 'Inactive' }}</span></td>
              <td class="nowrap">{{ r.updatedAt | date: 'd MMM y' }}</td>
            </tr>
          } @empty { <tr><td colspan="8"><p class="st-empty">{{ list.loading() ? 'Loading…' : 'Nothing matches.' }}</p></td></tr> }
        </tbody>
      </table>
    </div>
    @if (list.data(); as p) { <st-pager [page]="p.page" [size]="p.size" [total]="p.total" [totalPages]="p.totalPages" (go)="page.set($event); list.load()" /> }
  `,
})
export class AdminCatalog {
  private readonly api = inject(StaffApi);
  private readonly router = inject(Router);
  protected readonly q = signal('');
  protected readonly kind = signal('');
  protected readonly active = signal('');
  protected readonly page = signal(0);
  protected readonly typed$ = new Subject<string>();
  protected readonly list = loadable(() =>
    this.api.catalog({ q: this.q(), kind: this.kind(), active: this.active() === '' ? null : this.active() === 'true', page: this.page(), size: 50 }),
  );

  constructor() {
    this.list.load();
    const sub = this.typed$.pipe(debounceTime(300)).subscribe((v) => {
      this.q.set(v.trim());
      this.reload();
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  protected reload(): void {
    this.page.set(0);
    this.list.load();
  }

  protected open(id: string): void {
    void this.router.navigate(['/admin/catalog', id]);
  }
}
