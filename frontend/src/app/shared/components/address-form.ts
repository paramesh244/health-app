import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Address } from '../../core/models/user.model';
import { LocationService } from '../../core/services/location.service';
import { Icon } from './icon';

@Component({
  selector: 'app-address-form',
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid" novalidate>
      <div class="field span-2">
        <span class="field-label">Save as</span>
        <div class="seg">
          @for (l of labels; track l) {
            <button type="button" class="chip" [class.is-active]="form.value.label === l" (click)="form.controls.label.setValue(l)">
              <app-icon [name]="l === 'Home' ? 'home' : l === 'Work' ? 'building' : 'pin'" [size]="16" /> {{ l }}
            </button>
          }
        </div>
      </div>
      <div class="field">
        <label for="af-pin">Pincode</label>
        <input id="af-pin" class="input" inputmode="numeric" maxlength="6" formControlName="pincode" placeholder="560001" (blur)="checkPin()" />
        @if (pinMsg(); as m) {
          <span class="pin-msg" [class.ok]="m.ok">{{ m.text }}</span>
        } @else if (form.controls.pincode.touched && form.controls.pincode.invalid) {
          <span class="field-error">Enter a valid 6-digit pincode</span>
        }
      </div>
      <div class="field">
        <label for="af-city">City</label>
        <select id="af-city" class="select" formControlName="city">
          @for (c of location.cities; track c.slug) {
            <option [value]="c.name">{{ c.name }}</option>
          }
        </select>
      </div>
      <div class="field span-2">
        <label for="af-l1">House / flat, building</label>
        <input id="af-l1" class="input" formControlName="line1" placeholder="Flat 402, Palm Grove Apartments" autocomplete="address-line1" />
        @if (form.controls.line1.touched && form.controls.line1.invalid) {
          <span class="field-error">This helps the eMedic find you</span>
        }
      </div>
      <div class="field span-2">
        <label for="af-l2">Street & area</label>
        <input id="af-l2" class="input" formControlName="line2" placeholder="12th Main, Indiranagar" autocomplete="address-line2" />
      </div>
      <div class="field span-2">
        <label for="af-lm">Landmark <span class="muted">(optional)</span></label>
        <input id="af-lm" class="input" formControlName="landmark" placeholder="Opposite City Park" />
      </div>
      <div class="actions span-2">
        <ng-content />
        <button type="submit" class="btn">{{ initial() ? 'Save address' : 'Add address' }}</button>
      </div>
    </form>
  `,
  styles: `
    .seg { display: flex; gap: 8px; flex-wrap: wrap; }
    .actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 4px; }
    .pin-msg { font-size: var(--fs-xs); font-weight: 600; color: var(--danger); }
    .pin-msg.ok { color: var(--success); }
  `,
})
export class AddressForm {
  private readonly fb = inject(FormBuilder);
  protected readonly location = inject(LocationService);
  readonly initial = input<Address | null>(null);
  readonly saved = output<Omit<Address, 'id'>>();

  protected readonly labels: Address['label'][] = ['Home', 'Work', 'Other'];
  protected readonly pinMsg = signal<{ ok: boolean; text: string } | null>(null);
  protected readonly form = this.fb.nonNullable.group({
    label: ['Home' as Address['label']],
    pincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    city: [this.location.city().name, Validators.required],
    line1: ['', [Validators.required, Validators.minLength(3)]],
    line2: [''],
    landmark: [''],
  });

  constructor() {
    effect(() => {
      const a = this.initial();
      this.pinMsg.set(null);
      if (a) this.form.setValue({ label: a.label, pincode: a.pincode, city: a.city, line1: a.line1, line2: a.line2 ?? '', landmark: a.landmark ?? '' });
      else this.form.reset({ label: 'Home', pincode: '', city: this.location.city().name, line1: '', line2: '', landmark: '' });
    });
  }

  protected checkPin(): void {
    const pin = this.form.value.pincode ?? '';
    if (!/^\d{6}$/.test(pin)) return;
    this.location.checkPincode(pin).subscribe((r) => {
      this.pinMsg.set({ ok: r.serviceable, text: r.serviceable ? `✓ Serviceable · ${r.city!.name}` : r.message });
      if (r.city) this.form.controls.city.setValue(r.city.name);
    });
  }

  protected submit(): void {
    if (this.form.invalid || this.pinMsg()?.ok === false) {
      this.form.markAllAsTouched();
      return;
    }
    this.saved.emit(this.form.getRawValue());
  }
}
