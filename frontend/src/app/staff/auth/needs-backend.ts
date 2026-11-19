import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../../shared/components/logo';

/** IS_MOCK=true: the staff area only works against the backend. */
@Component({
  selector: 'st-needs-backend',
  imports: [Logo, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../ui/staff-ui.css', './auth-card.css'],
  template: `
    <div class="st-auth">
      <div class="st-auth-card">
        <div class="brand"><app-logo /><span class="tag">Staff</span></div>
        <h1>Staff area needs the backend</h1>
        <p class="lead">This build runs in demo mode (<code>IS_MOCK=true</code>), which has no admin or eMedic data.
          Set <code>IS_MOCK=false</code> in <code>frontend/.env</code>, start the backend, and reload.</p>
        <a routerLink="/" class="btn btn--block">Back to the shop</a>
      </div>
    </div>
  `,
})
export class NeedsBackend {}
