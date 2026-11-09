import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Gender, Patient, Relation } from '../../core/models/user.model';

const RELATIONS: Relation[] = ['Self', 'Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Sibling', 'Other'];
const GENDERS: Gender[] = ['Male', 'Female', 'Other'];

@Component({
  selector: 'app-patient-form',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid" novalidate>
      <div class="field span-2">
        <label for="pf-name">Full name</label>
        <input id="pf-name" class="input" formControlName="name" placeholder="As on ID proof" autocomplete="name" />
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <span class="field-error">Please enter the patient's full name</span>
        }
      </div>
      <div class="field">
        <label for="pf-age">Age</label>
        <input id="pf-age" class="input" type="number" min="1" max="120" formControlName="age" placeholder="Years" />
        @if (form.controls.age.touched && form.controls.age.invalid) {
          <span class="field-error">Age must be 1–120</span>
        }
      </div>
      <div class="field">
        <label for="pf-rel">Relation</label>
        <select id="pf-rel" class="select" formControlName="relation">
          @for (r of relations; track r) {
            <option [value]="r">{{ r }}</option>
          }
        </select>
      </div>
      <div class="field span-2">
        <span class="field-label">Gender</span>
        <div class="seg" role="radiogroup" aria-label="Gender">
          @for (g of genders; track g) {
            <button type="button" class="chip" role="radio" [attr.aria-checked]="form.value.gender === g" [class.is-active]="form.value.gender === g" (click)="form.controls.gender.setValue(g)">{{ g }}</button>
          }
        </div>
      </div>
      <div class="actions span-2">
        <ng-content />
        <button type="submit" class="btn">{{ initial() ? 'Save changes' : 'Add member' }}</button>
      </div>
    </form>
  `,
  styles: `
    .seg { display: flex; gap: 8px; }
    .actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 4px; }
  `,
})
export class PatientForm {
  private readonly fb = inject(FormBuilder);
  readonly initial = input<Patient | null>(null);
  readonly defaultRelation = input<Relation>('Spouse');
  readonly saved = output<Omit<Patient, 'id'>>();

  protected readonly relations = RELATIONS;
  protected readonly genders = GENDERS;
  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    age: [30, [Validators.required, Validators.min(1), Validators.max(120)]],
    gender: ['Female' as Gender, Validators.required],
    relation: ['Spouse' as Relation, Validators.required],
  });

  constructor() {
    effect(() => {
      const p = this.initial();
      if (p) this.form.setValue({ name: p.name, age: p.age, gender: p.gender, relation: p.relation });
      else this.form.reset({ name: '', age: 30, gender: 'Female', relation: this.defaultRelation() });
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saved.emit({ ...v, name: v.name.trim(), age: Number(v.age) });
  }
}
