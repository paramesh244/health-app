import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Line drawing of a city's landmark for the city picker. Strokes use currentColor;
 * the parent tints it through --lm-fill (solid masses) and --lm-open (arches and gates).
 */
@Component({
  selector: 'app-city-landmark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      @switch (city()) {
        @case ('bengaluru') {
          <!-- Vidhana Soudha -->
          <path class="m" d="M18 74V54H102V74" />
          <path d="M15 54H105" />
          <path class="m" d="M46 54V40H74V54" />
          <path class="m" d="M48 40C48 31 55 27 60 21C65 27 72 31 72 40Z" />
          <path d="M60 21V15" /><circle cx="60" cy="13.5" r="1.5" />
          <path class="m" d="M20 54C20 49 23 47 25 45C27 47 30 49 30 54" />
          <path class="m" d="M90 54C90 49 93 47 95 45C97 47 100 49 100 54" />
          <path d="M18 60H48M72 60H102" />
          <path d="M24 60V74M30 60V74M36 60V74M42 60V74M78 60V74M84 60V74M90 60V74M96 60V74" />
          <path class="o" d="M52 74V64C52 60 56 58 60 58C64 58 68 60 68 64V74" />
          <path d="M53 44V50M60 44V50M67 44V50" />
        }
        @case ('mumbai') {
          <!-- Gateway of India -->
          <path class="m" d="M26 74V38H94V74" />
          <path d="M24 38H96" />
          <path class="m" d="M30 38V32H90V38" />
          <path class="m" d="M28 32V24H36V32M84 32V24H92V32" />
          <path class="m" d="M28 24C28 19 32 18 32 15C32 18 36 19 36 24ZM84 24C84 19 88 18 88 15C88 18 92 19 92 24Z" />
          <path class="m" d="M50 32V27H56V32M64 32V27H70V32" />
          <path class="m" d="M50 27C50 24 53 23 53 21C53 23 56 24 56 27ZM64 27C64 24 67 23 67 21C67 23 70 24 70 27Z" />
          <path d="M46 38V74M74 38V74" />
          <path class="o" d="M48 74V54C48 46 53 42 60 42C67 42 72 46 72 54V74" />
          <path class="o" d="M32 74V62C32 58 35 56 38 56C41 56 44 58 44 62V74M76 74V62C76 58 79 56 82 56C85 56 88 58 88 62V74" />
          <path class="o" d="M35 45H41V50H35ZM79 45H85V50H79Z" />
        }
        @case ('delhi') {
          <!-- India Gate -->
          <path class="m" d="M30 74V68H90V74" />
          <path class="m" d="M38 68V30H82V68" />
          <path d="M36 30H84M38 34H82" />
          <path class="m" d="M44 30V22H76V30" />
          <path class="m" d="M49 22V16H71V22" />
          <path class="m" d="M53 16C53 11 57 9 60 9C63 9 67 11 67 16" />
          <path d="M48 26H72" stroke-dasharray="2 2.5" />
          <path d="M43 40V64M77 40V64" />
          <path class="o" d="M50 68V46C50 40 54 37 60 37C66 37 70 40 70 46V68" />
          <path d="M18 74V58M15.5 58H20.5M102 74V58M99.5 58H104.5" />
        }
        @case ('gurugram') {
          <!-- Cyber City towers -->
          <path class="m" d="M28 74V30H46V74" />
          <path d="M28 38H46M28 46H46M28 54H46M28 62H46" />
          <path class="m" d="M50 74V12L70 20V74Z" />
          <path d="M56.5 14.6V74M63.5 17.4V74" />
          <path class="m" d="M74 74V40C80 35.5 88 35.5 94 40V74" />
          <path d="M74 48H94M74 56H94M74 64H94M84 36.6V74" />
          <path d="M16 74V68M104 74V67" />
          <circle class="m" cx="16" cy="64.5" r="3.5" /><circle class="m" cx="104" cy="63" r="4" />
        }
        @case ('hyderabad') {
          <!-- Charminar -->
          <path class="m" d="M34 74V36H86V74" />
          <path class="m" d="M38 36V30H82V36" />
          <path d="M42 36V33.5C42 32 43 31.5 44 31.5C45 31.5 46 32 46 33.5V36M50 36V33.5C50 32 51 31.5 52 31.5C53 31.5 54 32 54 33.5V36M58 36V33.5C58 32 59 31.5 60 31.5C61 31.5 62 32 62 33.5V36M66 36V33.5C66 32 67 31.5 68 31.5C69 31.5 70 32 70 33.5V36M74 36V33.5C74 32 75 31.5 76 31.5C77 31.5 78 32 78 33.5V36" />
          <path class="m" d="M26 74V20H34V74M86 74V20H94V74" />
          <path d="M24 30H36M24 44H36M84 30H96M84 44H96" />
          <path class="m" d="M26 20C26 15 30 13 30 9C30 13 34 15 34 20ZM86 20C86 15 90 13 90 9C90 13 94 15 94 20Z" />
          <path d="M30 9V5M90 9V5" />
          <path class="o" d="M46 74V56C46 47 52 42 60 42C68 42 74 47 74 56V74" />
        }
        @case ('pune') {
          <!-- Shaniwar Wada -->
          <path class="m" d="M10 74V50H110V74" />
          <path d="M30 50V47H33V50M35 50V47H38V50M40 50V47H43V50M78 50V47H81V50M83 50V47H86V50M88 50V47H91V50" />
          <path class="m" d="M12 74V44C12 42 14 41 20 41C26 41 28 42 28 44V74M92 74V44C92 42 94 41 100 41C106 41 108 42 108 44V74" />
          <path class="m" d="M44 74V32H76V74" />
          <path d="M46 32V29H49V32M52 32V29H55V32M65 32V29H68V32M71 32V29H74V32" />
          <path class="o" d="M50 37H70V44H50Z" />
          <path d="M56.7 37V44M63.3 37V44" />
          <path class="o" d="M52 74V58C52 53 56 50 60 50C64 50 68 53 68 58V74" />
          <path d="M60 32V17" />
          <path class="f" d="M60 17L69 19.5L60 22Z" />
        }
      }
      <path class="g" d="M6 74H114" />
    </svg>
  `,
  styles: `
    :host { display: block; }
    svg { display: block; width: 100%; height: auto; overflow: visible; }
    .m { fill: var(--lm-fill, transparent); transition: fill var(--t) var(--ease); }
    .o { fill: var(--lm-open, transparent); transition: fill var(--t) var(--ease); }
    .f { fill: currentColor; }
    .g { opacity: 0.35; }
  `,
})
export class CityLandmark {
  readonly city = input.required<string>();
}
