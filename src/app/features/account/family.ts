import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Patient } from '../../core/models/user.model';
import { FamilyService } from '../../core/services/family.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { PatientForm } from '../../shared/components/patient-form';

@Component({
  selector: 'app-family',
  imports: [Icon, Modal, PatientForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head">
      <div>
        <h2>Family members</h2>
        <p class="muted small">Book for everyone in one visit. Reports are organised per person.</p>
      </div>
      <button type="button" class="btn btn--sm" (click)="openNew()"><app-icon name="plus" [size]="16" /> Add member</button>
    </div>

    <div class="grid">
      @for (m of family.members(); track m.id) {
        <div class="mem">
          <span class="av" [attr.data-g]="m.gender">{{ m.name.charAt(0) }}</span>
          <div class="info">
            <b>{{ m.name }}</b>
            <span class="badge badge--neutral">{{ m.relation }}</span>
            <small>{{ m.gender }} · {{ m.age }} years</small>
          </div>
          <div class="acts">
            <button type="button" class="ib" (click)="edit(m)" [attr.aria-label]="'Edit ' + m.name"><app-icon name="edit" [size]="16" /></button>
            @if (m.relation !== 'Self') {
              <button type="button" class="ib del" (click)="remove(m)" [attr.aria-label]="'Remove ' + m.name"><app-icon name="trash" [size]="16" /></button>
            }
          </div>
        </div>
      }
      <button type="button" class="mem add" (click)="openNew()">
        <span class="av plus"><app-icon name="plus" [size]="20" /></span>
        <div class="info"><b>Add a family member</b><small>Parents, partner, kids</small></div>
      </button>
    </div>

    <app-modal [(open)]="open" [heading]="editing() ? 'Edit member' : 'Add family member'" eyebrow="Family">
      <app-patient-form [initial]="editing()" (saved)="save($event)">
        <button type="button" class="btn btn--ghost" (click)="open.set(false)">Cancel</button>
      </app-patient-form>
    </app-modal>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
    h2 { font-size: var(--fs-xl); }
    .grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 12px; }
    .mem { display: flex; align-items: center; gap: 14px; padding: 18px; border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--line); text-align: left; }
    .mem.add { border-style: dashed; background: transparent; }
    .mem.add:hover { border-color: var(--teal-400); background: var(--white); }
    .av { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; font-family: var(--font-display); font-size: 1.3rem; background: var(--teal-100); color: var(--teal-700); flex: none; }
    .av[data-g='Female'] { background: var(--coral-100); color: var(--coral-600); }
    .av.plus { background: var(--sand); color: var(--ink); }
    .info { flex: 1; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
    .info small { font-size: var(--fs-xs); color: var(--muted); }
    .acts { display: flex; gap: 4px; }
    .ib { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; color: var(--muted); }
    .ib:hover { background: var(--sand); color: var(--ink); }
    .ib.del:hover { background: var(--danger-100); color: var(--danger); }
  `,
})
export class Family {
  protected readonly family = inject(FamilyService);
  private readonly toast = inject(ToastService);
  protected readonly open = signal(false);
  protected readonly editing = signal<Patient | null>(null);

  protected openNew(): void {
    this.editing.set(null);
    this.open.set(true);
  }

  protected edit(p: Patient): void {
    this.editing.set(p);
    this.open.set(true);
  }

  protected save(data: Omit<Patient, 'id'>): void {
    const e = this.editing();
    if (e) this.family.update(e.id, data);
    else this.family.add(data);
    this.open.set(false);
    this.toast.show(e ? 'Member updated' : `${data.name} added to your family`);
  }

  protected remove(p: Patient): void {
    if (!confirm(`Remove ${p.name} from your family members?`)) return;
    this.family.remove(p.id);
    this.toast.show(`${p.name} removed`, 'info');
  }
}
