import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Photo } from '../../data/mock/media';

const url = (id: string, w: number, h?: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=78`;

/** Responsive, lazy photo. Fills its host; the host sets the size/shape. */
@Component({
  selector: 'app-photo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img
      [src]="src()"
      [attr.srcset]="srcset()"
      [attr.sizes]="sizes()"
      [alt]="photo().alt"
      [attr.loading]="eager() ? 'eager' : 'lazy'"
      [attr.fetchpriority]="eager() ? 'high' : null"
      decoding="async"
      [style.object-position]="photo().focus ?? '50% 50%'"
    />
  `,
  styles: `
    :host { display: block; overflow: hidden; background: linear-gradient(140deg, var(--tint), var(--accent-100)); }
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
  `,
})
export class PhotoImg {
  readonly photo = input.required<Photo>();
  /** Height / width. Omit to let the server keep the natural ratio. */
  readonly ratio = input<number | undefined>(undefined);
  readonly widths = input<number[]>([400, 800, 1200]);
  readonly sizes = input('100vw');
  readonly eager = input(false);

  private height(w: number) {
    const r = this.ratio();
    return r ? Math.round(w * r) : undefined;
  }

  protected readonly src = computed(() => {
    const w = this.widths()[1] ?? this.widths()[0];
    return url(this.photo().id, w, this.height(w));
  });
  protected readonly srcset = computed(() =>
    this.widths().map((w) => `${url(this.photo().id, w, this.height(w))} ${w}w`).join(', '),
  );
}
