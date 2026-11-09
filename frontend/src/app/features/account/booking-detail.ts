import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BRAND } from '../../core/config/brand';
import { Slot } from '../../core/models/booking.model';
import { BookingService, STATUS_FLOW, isActive } from '../../core/services/booking.service';
import { downloadIcs } from '../../core/utils/calendar';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { SlotPicker } from '../../shared/components/slot-picker';
import { InrPipe, RelativeDayPipe, Time12Pipe } from '../../shared/pipes/format.pipes';
import { STATUS_LABEL } from './status';

const CANCEL_REASONS = ['I want to change the tests', 'Booked by mistake', 'Found a better price', 'Doctor advised otherwise', 'Not feeling well enough today', 'Other'];

@Component({
  selector: 'app-booking-detail',
  imports: [RouterLink, DatePipe, Icon, Modal, SlotPicker, EmptyState, InrPipe, RelativeDayPipe, Time12Pipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking-detail.html',
  styleUrl: './booking-detail.css',
})
export class BookingDetail {
  private readonly bookings = inject(BookingService);
  protected readonly brand = inject(BRAND);
  readonly id = input.required<string>();

  protected readonly status = STATUS_LABEL;
  protected readonly reasons = CANCEL_REASONS;
  protected readonly booking = computed(() => this.bookings.find(this.id()));
  protected readonly active = computed(() => !!this.booking() && isActive(this.booking()!));
  protected readonly canModify = computed(() => ['booked', 'assigned'].includes(this.booking()?.status ?? ''));

  protected readonly timeline = computed(() => {
    const b = this.booking();
    if (!b) return [];
    const reached = STATUS_FLOW.findIndex((s) => s.status === b.status);
    return STATUS_FLOW.map((s, i) => {
      const event = b.timeline.find((e) => e.status === s.status);
      return {
        label: b.mode === 'home' ? s.home : s.lab,
        at: event?.at,
        note: event?.note,
        state:
          b.status === 'cancelled'
            ? event ? 'done' : 'todo'
            : i < reached || b.status === 'report-ready' ? 'done' : i === reached ? 'current' : 'todo',
      };
    });
  });

  protected readonly patientName = (id: string) => this.booking()?.patients.find((p) => p.id === id)?.name.split(' ')[0] ?? '';

  protected readonly rescheduleOpen = signal(false);
  protected readonly newSlot = signal<Slot | null>(null);
  protected readonly cancelOpen = signal(false);
  protected readonly reason = signal(CANCEL_REASONS[0]);

  protected confirmReschedule(): void {
    const s = this.newSlot();
    if (!s) return;
    this.bookings.reschedule(this.id(), s);
    this.rescheduleOpen.set(false);
    this.newSlot.set(null);
  }

  protected confirmCancel(): void {
    this.bookings.cancel(this.id(), this.reason());
    this.cancelOpen.set(false);
  }

  protected addToCalendar(): void {
    const b = this.booking();
    if (b) downloadIcs(b, this.brand.name);
  }
}
