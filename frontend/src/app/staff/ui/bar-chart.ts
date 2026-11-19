import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';

export interface Bar {
  label: string;
  /** Short axis label, e.g. "Mon 17". */
  tick: string;
  value: number;
  /** Extra line in the tooltip, e.g. revenue. */
  detail?: string;
}

/**
 * Single-series vertical bars (one brand hue, no legend: the panel title names the series). Recessive grid, bars
 * anchored to the baseline with a 4px rounded top, a hover/focus tooltip per bar with a hit area wider than the bar,
 * the peak labelled directly, and a visually hidden table for screen readers.
 */
@Component({
  selector: 'st-bar-chart',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chart" (mouseleave)="hover.set(null)">
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" preserveAspectRatio="none" role="img" [attr.aria-label]="label()">
        @for (g of grid(); track g.y) {
          <line [attr.x1]="0" [attr.x2]="W" [attr.y1]="g.y" [attr.y2]="g.y" class="grid" />
        }
        @for (b of geometry(); track b.i) {
          <path [attr.d]="b.path" class="bar" [class.dim]="hover() !== null && hover() !== b.i" />
        }
        <line [attr.x1]="0" [attr.x2]="W" [attr.y1]="BASE" [attr.y2]="BASE" class="axis" />
      </svg>
      <div class="hits">
        @for (b of geometry(); track b.i) {
          <button type="button" class="hit" [style.left.%]="b.leftPct" [style.width.%]="b.widthPct"
                  (mouseenter)="hover.set(b.i)" (focus)="hover.set(b.i)" (blur)="hover.set(null)"
                  [attr.aria-label]="b.bar.label + ': ' + b.bar.value + (b.bar.detail ? ', ' + b.bar.detail : '')"></button>
        }
      </div>
      @for (g of grid(); track g.y) {
        <span class="yl" [style.top.%]="(g.y / H) * 100">{{ g.v | number }}</span>
      }
      @if (peak(); as p) {
        @if (hover() === null) {
          <span class="peak" [style.left.%]="p.centerPct" [style.top.%]="(p.top / H) * 100">{{ p.bar.value | number }}</span>
        }
      }
      @if (hovered(); as h) {
        <div class="tip" [style.left.%]="h.centerPct" [style.top.%]="(h.top / H) * 100">
          <b>{{ h.bar.label }}</b>
          <span>{{ h.bar.value | number }} {{ unit() }}</span>
          @if (h.bar.detail) { <span>{{ h.bar.detail }}</span> }
        </div>
      }
    </div>
    <div class="ticks">
      @for (b of geometry(); track b.i) {
        @if (showTick(b.i)) { <span [style.left.%]="b.centerPct">{{ b.bar.tick }}</span> }
      }
    </div>
    <table class="visually-hidden">
      <caption>{{ label() }}</caption>
      <tr><th>Day</th><th>{{ unit() }}</th><th>Detail</th></tr>
      @for (b of bars(); track b.label) { <tr><td>{{ b.label }}</td><td>{{ b.value }}</td><td>{{ b.detail }}</td></tr> }
    </table>
  `,
  styles: `
    :host { display: block; }
    .chart { position: relative; height: 220px; margin-left: 34px; }
    svg { width: 100%; height: 100%; display: block; overflow: visible; }
    .grid { stroke: var(--line); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .axis { stroke: var(--line-2); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .bar { fill: var(--brand-600); transition: opacity var(--t-fast); }
    .bar.dim { opacity: .35; }
    .hits { position: absolute; inset: 0; }
    .hit { position: absolute; top: 0; bottom: 0; background: transparent; border: 0; cursor: default; }
    .hit:focus-visible { outline: 2px solid var(--brand-400); outline-offset: -2px; border-radius: 6px; }
    .yl { position: absolute; left: -34px; width: 28px; text-align: right; transform: translateY(-50%); font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
    .peak { position: absolute; transform: translate(-50%, -130%); font-size: 11px; font-weight: 700; color: var(--text-2); pointer-events: none; }
    .tip { position: absolute; transform: translate(-50%, calc(-100% - 10px)); background: var(--ink); color: var(--ivory); border-radius: 10px;
      padding: 8px 10px; font-size: 12px; display: flex; flex-direction: column; gap: 2px; white-space: nowrap; pointer-events: none; box-shadow: var(--sh-2); z-index: 2; }
    .tip b { font-weight: 700; }
    .ticks { position: relative; height: 22px; margin-left: 34px; }
    .ticks span { position: absolute; top: 6px; transform: translateX(-50%); font-size: 11px; color: var(--muted); white-space: nowrap; }
  `,
})
export class BarChart {
  readonly bars = input.required<Bar[]>();
  readonly label = input('Chart');
  readonly unit = input('');
  protected readonly hover = signal<number | null>(null);

  protected readonly W = 600;
  protected readonly H = 220;
  protected readonly BASE = 210;
  private readonly TOP = 18;

  private readonly max = computed(() => {
    const m = Math.max(1, ...this.bars().map((b) => b.value));
    const step = niceStep(m / 3);
    return Math.ceil(m / step) * step;
  });

  protected readonly grid = computed(() => {
    const max = this.max();
    const step = niceStep(max / 3);
    const lines: { y: number; v: number }[] = [];
    for (let v = 0; v <= max + 1e-9; v += step) lines.push({ y: this.y(v), v });
    return lines;
  });

  protected readonly geometry = computed(() => {
    const n = this.bars().length || 1;
    const slot = this.W / n;
    const w = Math.max(4, Math.min(36, slot * 0.6));
    return this.bars().map((bar, i) => {
      const cx = slot * i + slot / 2;
      const top = this.y(bar.value);
      const h = this.BASE - top;
      const r = Math.min(4, h, w / 2);
      const x0 = cx - w / 2, x1 = cx + w / 2;
      const path = h <= 0 ? '' : `M${x0},${this.BASE} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x1 - r} Q${x1},${top} ${x1},${top + r} V${this.BASE} Z`;
      return { i, bar, path, top, centerPct: (cx / this.W) * 100, leftPct: (slot * i / this.W) * 100, widthPct: (slot / this.W) * 100 };
    });
  });

  protected readonly hovered = computed(() => (this.hover() === null ? null : this.geometry()[this.hover()!]));
  protected readonly peak = computed(() => {
    const g = this.geometry();
    if (!g.length || g.every((b) => b.bar.value === 0)) return null;
    return g.reduce((a, b) => (b.bar.value > a.bar.value ? b : a));
  });

  /** Thin the axis labels when there are many bars. */
  protected showTick(i: number): boolean {
    const n = this.bars().length;
    const every = n <= 10 ? 1 : n <= 20 ? 2 : Math.ceil(n / 8);
    return i % every === 0 || i === n - 1;
  }

  private y(v: number): number {
    return this.BASE - (v / this.max()) * (this.BASE - this.TOP);
  }
}

function niceStep(raw: number): number {
  if (raw <= 1) return 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}
