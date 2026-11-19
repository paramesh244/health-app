import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Icon } from '../../shared/components/icon';
import { Logo } from '../../shared/components/logo';
import { StaffSession } from '../data/staff-session';

/** eMedic app frame: phone-first, one column. */
@Component({
  selector: 'st-emedic-shell',
  imports: [RouterOutlet, RouterLink, Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../ui/staff-ui.css'],
  template: `
    <div class="st-root st-em">
      <header class="st-em-top">
        <a routerLink="/emedic" class="st-em-brand"><app-logo /></a>
        <div class="st-em-me">
          <span><b>{{ session.staff()?.name }}</b><small>eMedic</small></span>
          <a routerLink="/staff/password" class="st-em-ic" aria-label="Change password"><app-icon name="lock" [size]="18" /></a>
          <button type="button" class="st-em-ic" (click)="session.logout()" aria-label="Sign out"><app-icon name="logout" [size]="18" /></button>
        </div>
      </header>
      <main class="st-em-body" id="main"><router-outlet /></main>
    </div>
  `,
  styles: `
    .st-em-top { position: sticky; top: 0; z-index: 30; display: flex; justify-content: space-between; align-items: center; gap: 12px;
      padding: 10px 16px; background: var(--surface); border-bottom: 1px solid var(--line); }
    .st-em-me { display: flex; align-items: center; gap: 6px; }
    .st-em-me span { display: flex; flex-direction: column; align-items: flex-end; margin-right: 6px; line-height: 1.2; }
    .st-em-me b { font-size: var(--fs-sm); }
    .st-em-me small { font-size: 11px; color: var(--brand-600); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
    .st-em-ic { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; color: var(--text-2); background: var(--canvas-2); }
    .st-em-body { max-width: 680px; margin: 0 auto; padding: 18px 16px 48px; }
  `,
})
export class EmedicShell {
  protected readonly session = inject(StaffSession);
}
