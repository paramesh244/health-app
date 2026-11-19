import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { apiErrorMessage } from '../../core/services/http/api';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { StaffApi } from '../data/staff-api';
import { StaffSession } from '../data/staff-session';
import { StaffAccount } from '../data/staff.models';
import { loadable } from '../ui/load';

type Dialog = 'create' | 'edit' | 'password' | null;

/** SUPER_ADMIN: admin and super admin accounts. */
@Component({
  selector: 'st-admins',
  imports: [FormsModule, DatePipe, Icon, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head">
      <div><h1>Admins</h1><p>Super admins can do everything; admins can do everything except the catalog, cities & centres, admins and the audit log.</p></div>
      <div class="st-actions"><button type="button" class="btn btn--sm" (click)="open('create', null)"><app-icon name="plus" [size]="16" /> Add admin</button></div>
    </div>
    @if (list.error()) { <p class="st-error">{{ list.error() }}</p> }
    <div class="st-table-wrap"><table class="st-table">
      <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead>
      <tbody>
        @for (a of list.data() ?? []; track a.id) {
          <tr [class.st-off]="!a.active">
            <td><b>{{ a.name }}</b>@if (a.id === me()) { <span class="st-pill">You</span> }</td>
            <td class="st-mono">{{ a.username }}</td>
            <td><span class="st-pill role">{{ a.role === 'SUPER_ADMIN' ? 'Super admin' : 'Admin' }}</span></td>
            <td class="nowrap">{{ a.lastLoginAt ? (a.lastLoginAt | date: 'd MMM y, h:mm a') : 'Never' }}@if (a.mustChangePassword) { <span class="st-sub">Temporary password</span> }</td>
            <td><span class="st-pill" [class.on]="a.active" [class.off]="!a.active">{{ a.active ? 'Active' : 'Disabled' }}</span></td>
            <td><div class="st-row-actions">
              <button type="button" class="btn btn--ghost btn--sm" (click)="open('edit', a)">Edit</button>
              @if (a.id !== me()) { <button type="button" class="btn btn--ghost btn--sm" (click)="open('password', a)">Reset password</button> }
            </div></td>
          </tr>
        }
      </tbody>
    </table></div>

    <app-modal [open]="dialog() !== null" (openChange)="!$event && dialog.set(null)" [heading]="heading()" eyebrow="Admin account">
      <form (ngSubmit)="save()">
        <div class="st-form">
          @if (dialog() !== 'password') {
            <div><label class="st-label" for="ad-name">Name</label><input id="ad-name" class="input" name="name" [(ngModel)]="form.name" required maxlength="100" /></div>
            <div><label class="st-label" for="ad-role">Role</label><select id="ad-role" class="select" name="role" [(ngModel)]="form.role" [disabled]="editingSelf()">
              <option value="ADMIN">Admin</option><option value="SUPER_ADMIN">Super admin</option></select></div>
          }
          @if (dialog() === 'create') {
            <div><label class="st-label" for="ad-user">Username</label><input id="ad-user" class="input" name="username" [(ngModel)]="form.username" required autocapitalize="none" /></div>
          }
          @if (dialog() !== 'edit') {
            <div><label class="st-label" for="ad-pass">Temporary password</label><input id="ad-pass" class="input" name="password" [(ngModel)]="form.password" required autocomplete="new-password" />
              <p class="st-hint">10+ characters with a letter and a digit. They choose their own at next sign-in{{ dialog() === 'password' ? '; their sessions end now' : '' }}.</p></div>
          }
          @if (dialog() === 'edit' && !editingSelf()) {
            <label class="st-check span"><input type="checkbox" name="active" [(ngModel)]="form.active" /> Active (can sign in)</label>
          }
        </div>
        <div class="st-foot"><button type="button" class="btn btn--ghost" (click)="dialog.set(null)">Cancel</button><button type="submit" class="btn" [disabled]="busy()">Save</button></div>
      </form>
    </app-modal>
  `,
})
export class AdminAdmins {
  private readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  private readonly session = inject(StaffSession);
  protected readonly list = loadable(() => this.api.admins());
  protected readonly dialog = signal<Dialog>(null);
  protected readonly busy = signal(false);
  protected readonly me = computed(() => this.session.staff()?.id);
  protected form = { name: '', role: 'ADMIN', username: '', password: '', active: true };
  private target: StaffAccount | null = null;
  protected readonly editingSelf = signal(false);
  protected readonly heading = computed(() => ({ create: 'Add an admin', edit: 'Edit admin', password: 'Reset password', none: '' })[this.dialog() ?? 'none']);

  constructor() {
    this.list.load();
  }

  protected open(d: Exclude<Dialog, null>, a: StaffAccount | null): void {
    this.target = a;
    this.editingSelf.set(!!a && a.id === this.me());
    this.form = { name: a?.name ?? '', role: a?.role ?? 'ADMIN', username: '', password: '', active: a?.active ?? true };
    this.dialog.set(d);
  }

  protected save(): void {
    const d = this.dialog(), f = this.form, a = this.target;
    if (!d) return;
    const call: Observable<StaffAccount> =
      d === 'create' ? this.api.createAdmin({ username: f.username, name: f.name, role: f.role, password: f.password })
      : d === 'edit' ? this.api.updateAdmin(a!.id, { name: f.name, role: f.role, active: f.active })
      : this.api.resetAdminPassword(a!.id, f.password);
    this.busy.set(true);
    call.subscribe({
      next: (r) => {
        this.busy.set(false);
        this.dialog.set(null);
        this.toast.show(d === 'create' ? `${r.username} created. Share the temporary password securely.` : d === 'password' ? 'Temporary password set' : 'Saved');
        this.list.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 6000);
      },
    });
  }
}
