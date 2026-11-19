import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BookingStatus } from '../../core/models/booking.model';
import { STATUS_LABEL } from '../../features/account/status';

/** A booking status as a badge, with the same labels customers see. */
@Component({
  selector: 'st-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="info().tone">{{ info().label }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<BookingStatus>();
  protected readonly info = computed(() => STATUS_LABEL[this.status()] ?? { label: this.status(), tone: 'badge badge--neutral' });
}
