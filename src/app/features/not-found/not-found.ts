import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiService } from '../../core/services/ui.service';
import { Icon } from '../../shared/components/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page wrap">
      <p class="code">404</p>
      <h1>This page took a sick day.</h1>
      <p class="muted">The link may be broken or the page may have moved. Let's get you back to feeling better.</p>
      <div class="ctas">
        <a routerLink="/" class="btn">Go home</a>
        <button type="button" class="btn btn--ghost" (click)="ui.openSearch()"><app-icon name="search" [size]="18" /> Search tests</button>
      </div>
    </div>
  `,
  styles: `
    .wrap { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; padding-top: 80px; }
    .code { font-family: var(--font-display); font-size: clamp(6rem, 18vw, 11rem); line-height: 1; color: var(--teal-100); -webkit-text-stroke: 2px var(--teal-600); }
    h1 { font-size: var(--fs-2xl); }
    .ctas { display: flex; gap: 12px; margin-top: 16px; }
  `,
})
export class NotFound {
  protected readonly ui = inject(UiService);
}
