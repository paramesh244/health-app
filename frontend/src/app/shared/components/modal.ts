import { ChangeDetectionStrategy, Component, ElementRef, effect, input, model, viewChild } from '@angular/core';
import { Icon } from './icon';

/** Accessible modal built on <dialog> (focus trap + Esc for free). Bottom sheet on mobile. */
@Component({
  selector: 'app-modal',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg [class]="'dlg ' + size()" (close)="open.set(false)" (click)="onBackdrop($event)" [attr.aria-label]="heading()">
      @if (open()) {
        <div class="inner">
          <header class="head">
            <div>
              @if (eyebrow()) {
                <p class="eyebrow">{{ eyebrow() }}</p>
              }
              <h2 class="title">{{ heading() }}</h2>
            </div>
            <button type="button" class="x" (click)="open.set(false)" aria-label="Close dialog">
              <app-icon name="close" [size]="20" />
            </button>
          </header>
          <div class="body"><ng-content /></div>
          <ng-content select="[modal-footer]" />
        </div>
      }
    </dialog>
  `,
  styles: `
    .dlg {
      padding: 0; border: 0; color: inherit;
      width: min(560px, calc(100vw - 32px));
      max-height: min(86vh, 860px);
      border-radius: var(--r-xl);
      background: var(--ivory);
      box-shadow: var(--sh-3);
    }
    .dlg.lg { width: min(760px, calc(100vw - 32px)); }
    .dlg.sm { width: min(420px, calc(100vw - 32px)); }
    .dlg[open] { animation: in 260ms var(--ease); }
    .dlg::backdrop { background: rgb(var(--shadow-rgb) / 0.45); backdrop-filter: blur(4px); }
    .inner { display: flex; flex-direction: column; max-height: inherit; }
    .head {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;
      padding: 24px 24px 12px;
    }
    .title { font-size: var(--fs-xl); margin-top: 4px; }
    .x {
      width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
      background: var(--white); border: 1px solid var(--line); flex: none;
      transition: transform var(--t) var(--ease);
    }
    .x:hover { transform: rotate(90deg); }
    .body { padding: 8px 24px 24px; overflow-y: auto; }
    @media (max-width: 639px) {
      .dlg, .dlg.lg, .dlg.sm {
        width: 100vw; max-width: 100vw; margin: auto 0 0; border-radius: var(--r-xl) var(--r-xl) 0 0;
        max-height: 92dvh;
      }
      .dlg[open] { animation: sheet 300ms var(--ease); }
    }
    @keyframes in { from { opacity: 0; transform: translateY(16px) scale(0.98); } }
    @keyframes sheet { from { transform: translateY(100%); } }
  `,
})
export class Modal {
  readonly open = model(false);
  readonly heading = input('');
  readonly eyebrow = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const el = this.dlg().nativeElement;
      if (this.open() && !el.open) el.showModal();
      if (!this.open() && el.open) el.close();
      document.body.classList.toggle('no-scroll', this.open());
    });
  }

  protected onBackdrop(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.open.set(false);
  }
}
