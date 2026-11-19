import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CatalogItem, ParameterGroup } from '../../core/models/catalog.model';
import { CatalogService } from '../../core/services/catalog.service';
import { apiErrorMessage } from '../../core/services/http/api';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { StaffApi } from '../data/staff-api';
import { CatalogItemForm } from '../data/staff.models';
import { csv, lines } from '../ui/staff-format';

const SAMPLES = ['Blood', 'Urine', 'Stool', 'Swab'];

/** Editable text versions of the list fields. */
interface Draft {
  form: CatalogItemForm;
  groups: string;
  who: string;
  prep: string;
}

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
const groupsToText = (g: ParameterGroup[]) => g.map((x) => `${x.name}: ${x.parameters.join(', ')}`).join('\n');
const textToGroups = (t: string): ParameterGroup[] =>
  lines(t).map((line) => {
    const i = line.indexOf(':');
    return i < 0 ? { name: line, parameters: [line] } : { name: line.slice(0, i).trim(), parameters: csv(line.slice(i + 1)) };
  });

/** SUPER_ADMIN: create or edit a test/package. */
@Component({
  selector: 'st-catalog-edit',
  imports: [FormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/catalog" class="st-back"><app-icon name="arrow-left" [size]="16" /> Catalog</a>
    @if (error()) { <p class="st-error">{{ error() }}</p> }
    @if (draft(); as d) {
      <form (ngSubmit)="save()">
        <div class="st-head">
          <div><h1>{{ isNew() ? 'New ' + (d.form.kind === 'test' ? 'test' : 'package') : d.form.name }}</h1>
            <p>{{ isNew() ? 'It goes live as soon as it is saved and active.' : id() }}</p></div>
          <div class="st-actions">
            @if (!isNew()) { <button type="button" class="btn btn--ghost btn--sm danger" (click)="remove()" [disabled]="busy()">Delete</button> }
            <button type="submit" class="btn btn--sm" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save' }}</button>
          </div>
        </div>

        <div class="st-cols">
          <div class="st-stack">
            <section class="st-panel">
              <h2>Basics</h2>
              <div class="st-form">
                <div><label class="st-label" for="ce-kind">Kind</label>
                  <select id="ce-kind" class="select" name="kind" [(ngModel)]="d.form.kind" [disabled]="!isNew()"><option value="test">Test</option><option value="package">Package</option></select></div>
                <div><label class="st-label" for="ce-name">Name</label><input id="ce-name" class="input" name="name" [(ngModel)]="d.form.name" (ngModelChange)="autoSlug($event)" required maxlength="200" /></div>
                <div><label class="st-label" for="ce-slug">Slug (URL)</label><input id="ce-slug" class="input st-mono" name="slug" [(ngModel)]="d.form.slug" (ngModelChange)="slugTouched = true" required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
                  <p class="st-hint">/{{ d.form.kind === 'test' ? 'tests' : 'packages' }}/{{ d.form.slug || '…' }}</p></div>
                <div><label class="st-label" for="ce-badge">Badge <span class="muted">(optional)</span></label><input id="ce-badge" class="input" name="badge" [(ngModel)]="d.form.badge" maxlength="40" placeholder="Bestseller" /></div>
                <div class="span"><label class="st-label" for="ce-desc">Description</label><textarea id="ce-desc" class="textarea" rows="3" name="description" [(ngModel)]="d.form.description" required maxlength="4000"></textarea></div>
              </div>
            </section>

            <section class="st-panel">
              <h2>Parameters <small>{{ paramCount() }} listed</small></h2>
              <label class="st-label" for="ce-groups">One group per line: <code>Group name: parameter, parameter, …</code></label>
              <textarea id="ce-groups" class="textarea mono" rows="6" name="groups" [(ngModel)]="d.groups" (ngModelChange)="groupsText.set($event)"></textarea>
              <div class="st-form" style="margin-top: 12px">
                <div><label class="st-label" for="ce-pc">Parameter count shown <span class="muted">(blank = {{ paramCount() }})</span></label>
                  <input id="ce-pc" class="input" type="number" min="0" name="parameterCount" [(ngModel)]="d.form.parameterCount" /></div>
              </div>
            </section>

            <section class="st-panel">
              <h2>For customers</h2>
              <div class="st-form">
                <div class="span"><label class="st-label" for="ce-who">Who should take it <span class="muted">(one per line)</span></label><textarea id="ce-who" class="textarea" rows="3" name="who" [(ngModel)]="d.who"></textarea></div>
                <div class="span"><label class="st-label" for="ce-prep">Preparation <span class="muted">(one per line)</span></label><textarea id="ce-prep" class="textarea" rows="3" name="prep" [(ngModel)]="d.prep"></textarea></div>
              </div>
            </section>
          </div>

          <div class="st-stack">
            <section class="st-panel">
              <h2>Price <small>{{ discount() }}% off</small></h2>
              <div class="st-form">
                <div><label class="st-label" for="ce-mrp">MRP (₹)</label><input id="ce-mrp" class="input" type="number" min="1" name="mrp" [(ngModel)]="d.form.mrp" (ngModelChange)="tick.set(tick() + 1)" required /></div>
                <div><label class="st-label" for="ce-price">Price (₹)</label><input id="ce-price" class="input" type="number" min="1" name="price" [(ngModel)]="d.form.price" (ngModelChange)="tick.set(tick() + 1)" required /></div>
              </div>
            </section>
            <section class="st-panel">
              <h2>Sample & report</h2>
              <div class="st-form">
                <div><label class="st-label" for="ce-tat">Report in (hours)</label><input id="ce-tat" class="input" type="number" min="1" name="tat" [(ngModel)]="d.form.tatHours" required /></div>
                <div><label class="st-label" for="ce-fast">Fasting (hours)</label><input id="ce-fast" class="input" type="number" min="0" max="24" name="fasting" [(ngModel)]="d.form.fastingHours" /></div>
                <div class="span"><span class="st-label">Samples</span><div class="chips">
                  @for (s of samples; track s) { <button type="button" class="chip" [attr.aria-pressed]="d.form.samples.includes(s)" (click)="toggle(d.form.samples, s)">{{ s }}</button> }
                </div></div>
              </div>
            </section>
            <section class="st-panel">
              <h2>Browse tags</h2>
              <span class="st-label">Body systems</span>
              <div class="chips">@for (t of catalog.systems; track t.slug) { <button type="button" class="chip" [attr.aria-pressed]="d.form.systems.includes(t.slug)" (click)="toggle(d.form.systems, t.slug)">{{ t.name }}</button> }</div>
              <span class="st-label">Conditions</span>
              <div class="chips">@for (t of catalog.conditions; track t.slug) { <button type="button" class="chip" [attr.aria-pressed]="d.form.conditions.includes(t.slug)" (click)="toggle(d.form.conditions, t.slug)">{{ t.name }}</button> }</div>
              <span class="st-label">For</span>
              <div class="chips">@for (t of catalog.audiences; track t.slug) { <button type="button" class="chip" [attr.aria-pressed]="d.form.audience.includes(t.slug)" (click)="toggle(d.form.audience, t.slug)">{{ t.name }}</button> }</div>
            </section>
            <section class="st-panel">
              <h2>Shop placement</h2>
              <div class="flags">
                <label class="st-check"><input type="checkbox" name="active" [(ngModel)]="d.form.active" /> Active (bookable)</label>
                <label class="st-check"><input type="checkbox" name="popular" [(ngModel)]="d.form.popular" /> Popular</label>
                <label class="st-check"><input type="checkbox" name="featured" [(ngModel)]="d.form.featured" /> Featured</label>
                <label class="st-check"><input type="checkbox" name="seasonal" [(ngModel)]="d.form.seasonal" /> Seasonal</label>
              </div>
              <div class="st-form" style="margin-top: 14px">
                <div><label class="st-label" for="ce-rating">Rating</label><input id="ce-rating" class="input" type="number" min="0" max="5" step="0.1" name="rating" [(ngModel)]="d.form.rating" /></div>
                <div><label class="st-label" for="ce-sort">Sort order</label><input id="ce-sort" class="input" type="number" name="sortOrder" [(ngModel)]="d.form.sortOrder" /></div>
              </div>
            </section>
          </div>
        </div>
      </form>
    } @else if (!error()) { <div class="skeleton st-skel"></div> }
  `,
  styles: `
    .danger { color: var(--danger); }
    .mono { font-family: ui-monospace, Menlo, monospace; font-size: 12.5px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .chips .chip { font-size: var(--fs-xs); }
    .flags { display: flex; flex-wrap: wrap; gap: 12px 20px; }
  `,
})
export class AdminCatalogEdit {
  private readonly api = inject(StaffApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly catalog = inject(CatalogService);
  /** Route param; missing on /admin/catalog/new. */
  readonly id = input<string>();
  protected readonly isNew = computed(() => !this.id());
  protected readonly draft = signal<Draft | null>(null);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly groupsText = signal('');
  protected readonly tick = signal(0);
  protected readonly samples = SAMPLES;
  protected slugTouched = false;

  protected readonly paramCount = computed(() => textToGroups(this.groupsText()).reduce((n, g) => n + g.parameters.length, 0));
  protected readonly discount = computed(() => {
    this.tick();
    const f = this.draft()?.form;
    return f && f.mrp > 0 ? Math.max(0, Math.round((1 - f.price / f.mrp) * 100)) : 0;
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => (id ? this.load(id) : this.start(this.blank())));
    });
  }

  private load(id: string): void {
    this.api.catalogItem(id).subscribe({
      next: (r) => {
        this.slugTouched = true;
        this.start({ ...this.toForm(r.item), active: r.active, sortOrder: r.sortOrder, parameterCount: r.item.parameterCount });
      },
      error: (e) => this.error.set(apiErrorMessage(e)),
    });
  }

  private start(form: CatalogItemForm): void {
    const groups = groupsToText(form.groups);
    this.groupsText.set(groups);
    this.draft.set({ form, groups, who: form.whoShouldTake.join('\n'), prep: form.preparation.join('\n') });
  }

  protected autoSlug(name: string): void {
    const d = this.draft();
    if (d && this.isNew() && !this.slugTouched) d.form.slug = slugify(name);
  }

  protected toggle(list: string[], value: string): void {
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1);
    else list.push(value);
    this.tick.set(this.tick() + 1);
  }

  protected save(): void {
    const d = this.draft();
    if (!d) return;
    if (!d.form.samples.length) {
      this.toast.show('Pick at least one sample type.', 'error');
      return;
    }
    if (Number(d.form.price) > Number(d.form.mrp)) {
      this.toast.show("The price can't be above the MRP.", 'error');
      return;
    }
    const groups = textToGroups(d.groups);
    const body: CatalogItemForm = {
      ...d.form,
      groups,
      parameterCount: d.form.parameterCount === null || (d.form.parameterCount as unknown) === '' ? null : Number(d.form.parameterCount),
      whoShouldTake: lines(d.who),
      preparation: lines(d.prep),
      badge: d.form.badge?.trim() || null,
    };
    this.busy.set(true);
    const call = this.isNew() ? this.api.createCatalogItem(body) : this.api.updateCatalogItem(this.id()!, body);
    call.subscribe({
      next: (r) => {
        this.busy.set(false);
        this.toast.show(`${r.item.name} saved${r.active ? ' — live in the shop' : ' (inactive)'}`);
        if (this.isNew()) void this.router.navigate(['/admin/catalog', r.item.id]);
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 7000);
      },
    });
  }

  protected remove(): void {
    const id = this.id();
    if (!id || !confirm('Delete this item for good? Items that were ever booked can only be deactivated.')) return;
    this.api.deleteCatalogItem(id).subscribe({
      next: () => {
        this.toast.show('Item deleted', 'info');
        void this.router.navigate(['/admin/catalog']);
      },
      error: (e) => this.toast.show(apiErrorMessage(e), 'error', undefined, 7000),
    });
  }

  private toForm(i: CatalogItem): CatalogItemForm {
    return {
      kind: i.kind, slug: i.slug, name: i.name, description: i.description, mrp: i.mrp, price: i.price, parameterCount: i.parameterCount,
      groups: i.groups, tatHours: i.tatHours, samples: [...i.samples], fastingHours: i.fastingHours, systems: [...i.systems],
      conditions: [...i.conditions], audience: [...i.audience], whoShouldTake: i.whoShouldTake, preparation: i.preparation,
      popular: !!i.popular, seasonal: !!i.seasonal, featured: !!i.featured, badge: i.badge ?? null, rating: i.rating ?? null,
      sortOrder: 100, active: true,
    };
  }

  private blank(): CatalogItemForm {
    return {
      kind: 'test', slug: '', name: '', description: '', mrp: 0, price: 0, parameterCount: null, groups: [], tatHours: 24,
      samples: ['Blood'], fastingHours: 0, systems: [], conditions: [], audience: [], whoShouldTake: [], preparation: [],
      popular: false, seasonal: false, featured: false, badge: null, rating: null, sortOrder: 500, active: true,
    };
  }
}
