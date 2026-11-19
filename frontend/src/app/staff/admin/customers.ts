import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { StaffApi } from '../data/staff-api';
import { Pager } from '../ui/pager';
import { loadable } from '../ui/load';

/** Customer lookup for support calls (read-only). */
@Component({
  selector: 'st-customers',
  imports: [FormsModule, RouterLink, DatePipe, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head"><div><h1>Customers</h1><p>Look someone up by phone, name or email.</p></div></div>
    <div class="st-filters">
      <input class="input grow" type="search" placeholder="Phone, name or email" [ngModel]="q()" (ngModelChange)="typed$.next($event)" aria-label="Search customers" />
    </div>
    @if (list.error()) { <p class="st-error">{{ list.error() }}</p> }
    <div class="st-table-wrap">
      <table class="st-table">
        <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Joined</th></tr></thead>
        <tbody>
          @for (c of list.data()?.items ?? []; track c.customer.id) {
            <tr class="st-link" (click)="open(c.customer.id)">
              <td><a class="strong" [routerLink]="c.customer.id" (click)="$event.stopPropagation()">{{ c.customer.name || 'No name yet' }}</a></td>
              <td class="nowrap">+91 {{ c.customer.phone }}</td>
              <td>{{ c.customer.email || '—' }}</td>
              <td class="nowrap">{{ c.createdAt | date: 'd MMM y' }}</td>
            </tr>
          } @empty { <tr><td colspan="4"><p class="st-empty">{{ list.loading() ? 'Loading…' : 'No customers found.' }}</p></td></tr> }
        </tbody>
      </table>
    </div>
    @if (list.data(); as p) { <st-pager [page]="p.page" [size]="p.size" [total]="p.total" [totalPages]="p.totalPages" (go)="go($event)" /> }
  `,
})
export class AdminCustomers {
  private readonly api = inject(StaffApi);
  private readonly router = inject(Router);
  protected readonly q = signal('');
  private readonly page = signal(0);
  protected readonly typed$ = new Subject<string>();
  protected readonly list = loadable(() => this.api.customers(this.q(), this.page()));

  constructor() {
    this.list.load();
    const sub = this.typed$.pipe(debounceTime(300)).subscribe((v) => {
      this.q.set(v.trim());
      this.page.set(0);
      this.list.load();
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  protected go(page: number): void {
    this.page.set(page);
    this.list.load();
  }

  protected open(id: string): void {
    void this.router.navigate(['/admin/customers', id]);
  }
}
