import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from './icon';

@Component({
  selector: 'app-toast-host',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="host" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="'toast ' + t.tone" role="status">
          <app-icon [name]="t.tone === 'error' ? 'alert' : t.tone === 'info' ? 'info' : 'check-circle'" [size]="18" />
          <span class="msg">{{ t.message }}</span>
          @if (t.action) {
            <a [routerLink]="t.action.link" (click)="toast.dismiss(t.id)">{{ t.action.label }}</a>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .host {
      position: fixed; z-index: 200; left: 50%; transform: translateX(-50%);
      bottom: calc(var(--bottom-nav-h) + 16px + env(safe-area-inset-bottom));
      display: flex; flex-direction: column; gap: 8px; align-items: center;
      width: min(440px, calc(100vw - 32px)); pointer-events: none;
    }
    @media (min-width: 960px) { .host { bottom: 28px; } }
    .toast {
      pointer-events: auto; width: 100%;
      display: flex; align-items: center; gap: 10px;
      padding: 12px 16px; border-radius: var(--r-md);
      background: var(--ink); color: var(--ivory);
      box-shadow: var(--sh-3); font-size: var(--fs-sm); font-weight: 500;
      animation: up 320ms var(--ease-spring);
    }
    .toast.success app-icon { color: var(--success-glow); }
    .toast.info app-icon { color: var(--gold); }
    .toast.error { background: var(--danger); }
    .msg { flex: 1; }
    a { color: var(--coral); font-weight: 700; white-space: nowrap; }
    @keyframes up { from { opacity: 0; transform: translateY(16px) scale(0.96); } }
  `,
})
export class ToastHost {
  protected readonly toast = inject(ToastService);
}
