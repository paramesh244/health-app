import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/** 24×24 stroke icons. Organ/system icons are drawn for this product. */
const ICONS: Record<string, string> = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.5L21 8H6"/><circle cx="10" cy="20.5" r="1.2"/><circle cx="17" cy="20.5" r="1.2"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-up': '<path d="m6 15 6-6 6 6"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'chevron-left': '<path d="m15 6-6 6 6 6"/>',
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  home: '<path d="M3.5 10.5 12 4l8.5 6.5V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1v-9.5Z"/>',
  building: '<path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19"/><path d="M8 8h3M8 12h3M8 16h3"/>',
  flask: '<path d="M9 3h6M10 3v6.5L4.6 18.2A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.8L14 9.5V3"/><path d="M7 15h10"/>',
  syringe: '<path d="m18 2 4 4M20 4l-9.5 9.5M14 4l6 6M8.5 11.5l4 4M4 20l3.5-3.5M6 13l5 5-2.5 2.5a2 2 0 0 1-2.8 0L4.5 19.3a2 2 0 0 1 0-2.8L7 14"/>',
  drop: '<path d="M12 3c-3.5 5-6.5 8.4-6.5 12a6.5 6.5 0 0 0 13 0C18.5 11.4 15.5 8 12 3Z"/><path d="M9 15.5a3 3 0 0 0 3 3"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z"/><path d="M7 12h2.5l1.2-2 2 4 1.3-2H17"/>',
  kidney: '<path d="M9.5 4C6 4 4 7.5 4 11.5S6 20 9.5 20c2 0 3-1.5 3-3.2 0-1.6-1.4-2.3-1.4-4.8s1.4-3.2 1.4-4.8C12.5 5.5 11.5 4 9.5 4Z"/><path d="M12.4 12H16c1.5 0 2.5 1 2.5 2.5V21"/>',
  liver: '<path d="M3.5 9.5C3.5 6.5 6 5 9 5h8.5c2 0 3 1.4 3 3 0 4-4.5 9.5-10 11-3 .8-5.5-1.4-6.4-4.3-.4-1.5-.6-3.5-.6-5.2Z"/><path d="M12 5c-.5 3 0 6 2 9"/>',
  thyroid: '<path d="M12 3v4M12 17v4"/><path d="M12 9c-1.6-2.6-6-2.5-6.5 1.5-.4 3.2 1.2 6.5 4 6.5 1.5 0 2.5-1.2 2.5-3 0 1.8 1 3 2.5 3 2.8 0 4.4-3.3 4-6.5C18 6.5 13.6 6.4 12 9Z"/>',
  hormone: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="7" r="2.5"/><circle cx="12" cy="17" r="2.5"/><path d="M9.2 8.2 11 15M14.8 8.2 13 15M9.5 7h5"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-15 0 9-5.5 15-13 15H5Z"/><path d="M5 19c3-4 6-7 10-9"/>',
  bone: '<path d="M8.5 15.5 15.5 8.5"/><path d="M15.5 8.5a2.3 2.3 0 1 1 2.9-2.9 2.3 2.3 0 1 1-2.9 2.9ZM8.5 15.5a2.3 2.3 0 1 1-2.9 2.9 2.3 2.3 0 1 1 2.9-2.9Z"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/>',
  'shield-check': '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  glucose: '<path d="M12 3c-3 4.4-5.5 7.3-5.5 10.5a5.5 5.5 0 0 0 11 0C17.5 10.3 15 7.4 12 3Z"/><path d="M9.5 13.5h5M12 11v5"/>',
  gut: '<path d="M8 3v3.5c0 1.4 1 2.5 2.5 2.5h4a3 3 0 0 1 0 6H9a2.5 2.5 0 0 0 0 5h6.5"/><path d="M15.5 20.5v-2"/>',
  ribbon: '<path d="M12 3.5a3.5 3.5 0 0 0-3.5 3.5c0 2.6 3.5 6.5 3.5 6.5s3.5-3.9 3.5-6.5A3.5 3.5 0 0 0 12 3.5Z"/><path d="M10.2 11.3 5.5 20.5l3-1 1.5 2.5 2-6.2M13.8 11.3l4.7 9.2-3-1-1.5 2.5-2-6.2"/>',
  thermometer: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z"/><path d="M12 9v7"/>',
  battery: '<rect x="3" y="7" width="16" height="10" rx="2.5"/><path d="M21 10.5v3M6.5 10v4"/>',
  flower: '<circle cx="12" cy="10" r="2.2"/><path d="M12 7.8C12 5 13.5 3.5 12 3c-1.5.5 0 2 0 4.8ZM14.2 10c2.8 0 4.3-1.5 4.8 0-.5 1.5-2 0-4.8 0ZM9.8 10c-2.8 0-4.3 1.5-4.8 0 .5-1.5 2 0 4.8 0ZM12 12.2V21M12 17c-2-2.5-4-2.5-5-2 1 2 3 2.5 5 2Z"/>',
  woman: '<circle cx="12" cy="8" r="4.5"/><path d="M12 12.5V21M9 18h6"/>',
  man: '<circle cx="10" cy="14" r="5"/><path d="M13.5 10.5 20 4M15 4h5v5"/>',
  senior: '<circle cx="10" cy="5" r="2"/><path d="M10 8.5c-2 0-3 1.5-3 3.5v3l2 1v5M10 8.5c1.5 0 2.5 1 3 2.5l1.5 2.5 2.5 1M17.5 12v9"/>',
  child: '<circle cx="12" cy="6" r="3"/><path d="M7 11.5 12 10l5 1.5M12 10v5.5M12 15.5 9.5 21M12 15.5l2.5 5.5"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8L12 3.5Z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  whatsapp: '<path d="M4 20l1.2-4A8.5 8.5 0 1 1 8 18.8L4 20Z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.4-2.4-1.8-2.8-2.8l.8-1-1-2L9 8.5Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  report: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M8 8h8M8 12h4M8 16h3"/><path d="m13 15.5 1.5 1.5 3-3.5"/>',
  tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9-8-8Z"/><circle cx="8" cy="8" r="1.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 10v4.5M12 17v.5"/>',
  sparkle: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z"/><path d="M19 16c.2 1.6.9 2.3 2.5 2.5-1.6.2-2.3.9-2.5 2.5-.2-1.6-.9-2.3-2.5-2.5 1.6-.2 2.3-.9 2.5-2.5Z"/>',
  bolt: '<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12l1-8Z"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14 -1.5 7 5-2.5 5 2.5-1.5-7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h10"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
  upi: '<path d="M7 4 12 20M12 4l5 16"/><path d="m14 12 5-8M5 4l5 8"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v.01M18 14.5v.01"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  sort: '<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/>',
  scooter: '<circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/><path d="M8 17.5h7l2-7h-3M14 6.5h3.5l1 4M5.5 15l2-4.5h4"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  sunrise: '<path d="M4 17a8 8 0 0 1 16 0M2.5 20.5h19M12 3v4M5.6 8.6 7 10M18.4 8.6 17 10"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  smartphone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/>',
  microscope: '<path d="M6 21h12M9 17.5h6M12 17.5V21M10 4.5l4-1.5 3 8-4 1.5-3-8ZM12.5 12A5 5 0 0 1 7 17.5"/>',
  doctor: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/><path d="M9 14.5v3.5a2 2 0 0 0 4 0M15 14.5V17"/><circle cx="15" cy="18" r="1"/>',
  refresh: '<path d="M20 11A8 8 0 0 0 5.5 6.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  quote: '<path d="M10 7H6a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h3v1a3 3 0 0 1-3 3M20 7h-4a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h3v1a3 3 0 0 1-3 3"/>',
  printer: '<path d="M7 9V3.5h10V9M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7" rx="1"/>',
  navigation: '<path d="m4 11 16-7-7 16-2-7-7-2Z"/>',
};

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg
    [attr.width]="size()"
    [attr.height]="size()"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    [attr.stroke-width]="stroke()"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    [innerHTML]="svg()"
  ></svg>`,
  styles: `:host { display: inline-flex; flex: none; line-height: 0; }`,
})
export class Icon {
  private readonly sanitizer = inject(DomSanitizer);
  readonly name = input.required<string>();
  readonly size = input(20);
  readonly stroke = input(1.7);
  protected readonly svg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(ICONS[this.name()] ?? ICONS['sparkle']),
  );
}
