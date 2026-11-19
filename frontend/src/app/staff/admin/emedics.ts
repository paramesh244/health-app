import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { apiErrorMessage } from '../../core/services/http/api';
import { LocationService } from '../../core/services/location.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { StaffApi } from '../data/staff-api';
import { AdminEmedic, EmedicForm } from '../data/staff.models';
import { loadable } from '../ui/load';
import { today } from '../ui/staff-format';

type Dialog = 'create' | 'edit' | 'login' | 'password' | null;

/** eMedics with their logins: add, edit, deactivate, create a login, reset a password. */
@Component({
  selector: 'st-emedics',
  imports: [FormsModule, RouterLink, Icon, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head">
      <div><h1>eMedics</h1><p>The people who collect samples. Each signs in to the eMedic app with a username and password.</p></div>
      <div class="st-actions"><button type="button" class="btn btn--sm" (click)="openCreate()"><app-icon name="plus" [size]="16" /> Add eMedic</button></div>
    </div>
    @if (list.error()) { <p class="st-error">{{ list.error() }}</p> }
    <div class="st-table-wrap">
      <table class="st-table">
        <thead><tr><th>eMedic</th><th>City</th><th class="num">Rating</th><th class="num">Collections</th><th class="num">Today</th><th>Login</th><th></th></tr></thead>
        <tbody>
          @for (e of list.data() ?? []; track e.id) {
            <tr [class.st-off]="!e.active">
              <td><b>{{ e.name }}</b><span class="st-sub">{{ e.phone }}</span></td>
              <td>{{ cityName(e.city) }}</td>
              <td class="num">★ {{ e.rating }}</td>
              <td class="num">{{ e.collections }}</td>
              <td class="num"><a class="link" routerLink="/admin/bookings" [queryParams]="{ emedicId: e.id, date: today }">{{ e.bookingsToday }}</a></td>
              <td>
                @if (e.account; as a) {
                  <span class="st-mono">{{ a.username }}</span>
                  <span class="st-sub">{{ a.mustChangePassword ? 'Temporary password' : a.lastLoginAt ? 'Signed in before' : 'Never signed in' }}</span>
                } @else { <span class="st-pill off">No login</span> }
              </td>
              <td>
                <div class="st-row-actions">
                  @if (!e.active) { <span class="st-pill off">Inactive</span> }
                  <button type="button" class="btn btn--ghost btn--sm" (click)="openEdit(e)">Edit</button>
                  @if (e.account) {
                    <button type="button" class="btn btn--ghost btn--sm" (click)="openPassword(e)">Reset password</button>
                  } @else {
                    <button type="button" class="btn btn--soft btn--sm" (click)="openLogin(e)">Create login</button>
                  }
                </div>
              </td>
            </tr>
          } @empty { <tr><td colspan="7"><p class="st-empty">{{ list.loading() ? 'Loading…' : 'No eMedics yet.' }}</p></td></tr> }
        </tbody>
      </table>
    </div>

    <app-modal [open]="dialog() !== null" (openChange)="!$event && dialog.set(null)" [heading]="heading()" eyebrow="eMedic">
      <form (ngSubmit)="save()">
        <div class="st-form">
          @if (dialog() === 'create' || dialog() === 'edit') {
            <div><label class="st-label" for="em-name">Name</label><input id="em-name" class="input" name="name" [(ngModel)]="form.name" required maxlength="100" /></div>
            <div><label class="st-label" for="em-phone">Phone</label><input id="em-phone" class="input" name="phone" [(ngModel)]="form.phone" required placeholder="+91 98450 22113" /></div>
            <div class="span"><label class="st-label" for="em-city">Works in</label>
              <select id="em-city" class="select" name="city" [(ngModel)]="form.city">
                <option [ngValue]="null">All cities</option>
                @for (c of location.cities; track c.slug) { <option [ngValue]="c.slug">{{ c.name }}</option> }
              </select></div>
          }
          @if (dialog() === 'edit') {
            <label class="st-check span"><input type="checkbox" name="active" [(ngModel)]="form.active" /> Active (can be assigned and can sign in)</label>
          }
          @if (dialog() === 'create' || dialog() === 'login') {
            <div><label class="st-label" for="em-user">Username</label><input id="em-user" class="input" name="username" [(ngModel)]="form.username" required autocapitalize="none" placeholder="priya.n" /></div>
          }
          @if (dialog() !== 'edit') {
            <div><label class="st-label" for="em-pass">Temporary password</label><input id="em-pass" class="input" name="password" [(ngModel)]="form.password" required autocomplete="new-password" />
              <p class="st-hint">10+ characters with a letter and a digit. They choose their own at first sign-in.</p></div>
          }
        </div>
        <div class="st-foot">
          <button type="button" class="btn btn--ghost" (click)="dialog.set(null)">Cancel</button>
          <button type="submit" class="btn" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class AdminEmedics {
  private readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  protected readonly location = inject(LocationService);
  protected readonly list = loadable(() => this.api.emedics());
  protected readonly dialog = signal<Dialog>(null);
  protected readonly busy = signal(false);
  protected readonly today = today();
  protected form: EmedicForm = { name: '', phone: '', city: null };
  private editing: AdminEmedic | null = null;

  protected readonly heading = computed(() =>
    ({ create: 'Add an eMedic', edit: 'Edit eMedic', login: 'Create a login', password: 'Reset password', none: '' })[this.dialog() ?? 'none'],
  );

  constructor() {
    this.list.load();
  }

  protected cityName(slug?: string | null): string {
    return slug ? (this.location.cities.find((c) => c.slug === slug)?.name ?? slug) : 'All cities';
  }

  protected openCreate(): void {
    this.editing = null;
    this.form = { name: '', phone: '', city: this.location.cities[0]?.slug ?? null, username: '', password: '' };
    this.dialog.set('create');
  }

  protected openEdit(e: AdminEmedic): void {
    this.editing = e;
    this.form = { name: e.name, phone: e.phone, city: e.city ?? null, active: e.active };
    this.dialog.set('edit');
  }

  protected openLogin(e: AdminEmedic): void {
    this.editing = e;
    this.form = { name: e.name, phone: e.phone, city: e.city ?? null, username: '', password: '' };
    this.dialog.set('login');
  }

  protected openPassword(e: AdminEmedic): void {
    this.editing = e;
    this.form = { name: e.name, phone: e.phone, city: e.city ?? null, password: '' };
    this.dialog.set('password');
  }

  protected save(): void {
    const f = this.form, e = this.editing;
    const calls: Record<Exclude<Dialog, null>, () => Observable<unknown>> = {
      create: () => this.api.createEmedic(f),
      edit: () => this.api.updateEmedic(e!.id, { name: f.name, phone: f.phone, city: f.city, active: !!f.active }),
      login: () => this.api.createEmedicLogin(e!.id, f.username ?? '', f.password ?? ''),
      password: () => this.api.resetEmedicPassword(e!.id, f.password ?? ''),
    };
    const done = { create: `${f.name} added. Share their username and temporary password.`, edit: 'Saved',
      login: `Login created for ${f.name}`, password: `Temporary password set for ${f.name}` };
    const d = this.dialog();
    if (!d) return;
    this.busy.set(true);
    calls[d]().subscribe({
      next: () => {
        this.busy.set(false);
        this.dialog.set(null);
        this.toast.show(done[d]);
        this.list.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(err), 'error', undefined, 6000);
      },
    });
  }
}
