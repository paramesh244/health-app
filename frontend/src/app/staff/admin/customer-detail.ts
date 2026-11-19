import { ChangeDetectionStrategy, Component, effect, inject, input, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/components/icon';
import { InrPipe, Time12Pipe } from '../../shared/pipes/format.pipes';
import { StaffApi } from '../data/staff-api';
import { StatusBadge } from '../ui/status-badge';
import { loadable } from '../ui/load';

@Component({
  selector: 'st-customer-detail',
  imports: [RouterLink, DatePipe, InrPipe, Time12Pipe, Icon, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/customers" class="st-back"><app-icon name="arrow-left" [size]="16" /> All customers</a>
    @if (view.error()) { <p class="st-error">{{ view.error() }}</p> }
    @if (view.data(); as c) {
      <div class="st-head">
        <div><h1>{{ c.customer.name || 'No name yet' }}</h1><p>Customer since {{ c.createdAt | date: 'd MMM y' }}</p></div>
        <div class="st-actions"><a class="btn btn--soft btn--sm" [href]="'tel:+91' + c.customer.phone"><app-icon name="phone" [size]="16" /> +91 {{ c.customer.phone }}</a></div>
      </div>
      <div class="st-cols">
        <section class="st-panel">
          <h2>Bookings <small>{{ c.bookings.length }}</small></h2>
          <div class="st-table-wrap">
            <table class="st-table">
              <thead><tr><th>Booking</th><th>Slot</th><th>Tests</th><th class="num">Total</th><th>Status</th></tr></thead>
              <tbody>
                @for (b of c.bookings; track b.id) {
                  <tr>
                    <td><a class="st-mono strong" [routerLink]="['/admin/bookings', b.id]">{{ b.id }}</a></td>
                    <td class="nowrap">{{ b.slot.date | date: 'd MMM y' }}<span class="st-sub">{{ b.slot.start | time12 }}</span></td>
                    <td>{{ b.lines[0]?.name }}@if (b.lines.length > 1) { <span class="st-sub">+{{ b.lines.length - 1 }} more</span> }</td>
                    <td class="num">{{ b.bill.total | inr }}</td>
                    <td><st-status [status]="b.status" /></td>
                  </tr>
                } @empty { <tr><td colspan="5"><p class="st-empty">No bookings yet.</p></td></tr> }
              </tbody>
            </table>
          </div>
        </section>
        <div class="st-stack">
          <section class="st-panel">
            <h2>Contact</h2>
            <dl class="st-dl"><div><dt>Phone</dt><dd>+91 {{ c.customer.phone }}</dd></div><div><dt>Email</dt><dd>{{ c.customer.email || '—' }}</dd></div></dl>
          </section>
          <section class="st-panel">
            <h2>Family <small>{{ c.patients.length }}</small></h2>
            @for (p of c.patients; track p.id) { <p class="row-line"><b>{{ p.name }}</b> <span class="st-sub">{{ p.relation }} · {{ p.gender }} · {{ p.age }}y</span></p> }
            @empty { <p class="st-empty">None saved.</p> }
          </section>
          <section class="st-panel">
            <h2>Addresses <small>{{ c.addresses.length }}</small></h2>
            @for (a of c.addresses; track a.id) { <p class="row-line"><b>{{ a.label }}</b> <span class="st-sub">{{ a.line1 }}{{ a.line2 ? ', ' + a.line2 : '' }}, {{ a.city }} {{ a.pincode }}</span></p> }
            @empty { <p class="st-empty">None saved.</p> }
          </section>
        </div>
      </div>
    } @else if (view.loading()) { <div class="skeleton st-skel"></div> }
  `,
  styles: `.row-line { padding: 8px 0; border-top: 1px solid var(--line); font-size: var(--fs-sm); } .row-line:first-of-type { border-top: 0; }`,
})
export class AdminCustomerDetail {
  private readonly api = inject(StaffApi);
  readonly id = input.required<string>();
  protected readonly view = loadable(() => this.api.customer(this.id()));

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.view.load());
    });
  }
}
