import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogItem } from '../../core/models/catalog.model';
import { discountPercent } from '../../core/utils/pricing';
import { InrPipe, TatPipe } from '../pipes/format.pipes';
import { AddToCart } from './add-to-cart';
import { Icon } from './icon';

@Component({
  selector: 'app-item-card',
  imports: [RouterLink, Icon, AddToCart, InrPipe, TatPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card" [class.pkg]="isPackage()">
      <a class="hit" [routerLink]="link()" [attr.aria-label]="'View ' + item().name"></a>
      <header class="top">
        <div class="tags">
          @if (item().badge) {
            <span class="badge badge--gold">{{ item().badge }}</span>
          } @else if (item().seasonal) {
            <span class="badge badge--coral">Seasonal</span>
          } @else {
            <span class="badge badge--neutral">{{ isPackage() ? 'Health checkup' : 'Lab test' }}</span>
          }
          @if (off() >= 10) {
            <span class="off">{{ off() }}% off</span>
          }
        </div>
        <h3 class="name">{{ item().name }}</h3>
        @if (isPackage()) {
          <p class="desc">{{ item().description }}</p>
        }
      </header>

      <ul class="meta">
        <li>
          <app-icon name="flask" [size]="16" />
          <span><b>{{ item().parameterCount }}</b> {{ item().parameterCount === 1 ? 'parameter' : 'parameters' }}</span>
        </li>
        <li>
          <app-icon name="clock" [size]="16" />
          <span>Reports in <b>{{ item().tatHours | tat }}</b></span>
        </li>
        <li>
          <app-icon [name]="item().fastingHours ? 'moon' : 'sun'" [size]="16" />
          <span>{{ item().fastingHours ? item().fastingHours + 'h fasting' : 'No fasting' }}</span>
        </li>
      </ul>

      <footer class="foot">
        <div class="price">
          @if (item().mrp > item().price) {
            <s>{{ item().mrp | inr }}</s>
          }
          <strong>{{ item().price | inr }}</strong>
        </div>
        <app-add-to-cart [item]="item()" />
      </footer>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .card {
      position: relative; height: 100%;
      display: flex; flex-direction: column; gap: 16px;
      padding: 20px;
      background: var(--white);
      border: 1px solid var(--line);
      border-radius: var(--r-lg);
      transition: transform var(--t) var(--ease), box-shadow var(--t) var(--ease), border-color var(--t);
    }
    .card:hover { transform: translateY(-3px); box-shadow: var(--sh-3); border-color: var(--teal-200); }
    .card.pkg {
      background:
        radial-gradient(120% 70% at 100% 0%, var(--teal-50) 0%, transparent 55%),
        var(--white);
    }
    .hit { position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
    .top { display: flex; flex-direction: column; gap: 10px; }
    .tags { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .off { font-size: var(--fs-xs); font-weight: 700; color: var(--success); }
    .name {
      font-family: var(--font-sans); font-size: 1.02rem; font-weight: 700; line-height: 1.35;
      letter-spacing: -0.005em; color: var(--ink);
    }
    .pkg .name { font-family: var(--font-display); font-weight: 500; font-size: 1.28rem; line-height: 1.2; }
    .desc {
      color: var(--muted); font-size: var(--fs-sm);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .meta { display: grid; gap: 7px; font-size: var(--fs-sm); color: var(--text-2); margin-top: auto; }
    .meta li { display: flex; align-items: center; gap: 8px; }
    .meta app-icon { color: var(--teal-600); }
    .meta b { font-weight: 700; color: var(--ink); }
    .foot {
      display: flex; align-items: flex-end; justify-content: space-between; gap: 12px;
      padding-top: 16px; border-top: 1px dashed var(--line-2);
    }
    .foot app-add-to-cart { position: relative; z-index: 2; }
    .price { display: flex; flex-direction: column; line-height: 1.15; }
    .price s { color: var(--faint); font-size: var(--fs-sm); }
    .price strong { font-size: 1.35rem; font-weight: 700; color: var(--ink); letter-spacing: -0.01em; }
  `,
})
export class ItemCard {
  readonly item = input.required<CatalogItem>();
  protected readonly isPackage = computed(() => this.item().kind === 'package');
  protected readonly off = computed(() => discountPercent(this.item().mrp, this.item().price));
  protected readonly link = computed(() => ['/', this.isPackage() ? 'packages' : 'tests', this.item().slug]);
}
