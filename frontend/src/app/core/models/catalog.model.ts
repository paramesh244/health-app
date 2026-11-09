export type ItemKind = 'test' | 'package';
export type SampleType = 'Blood' | 'Urine' | 'Stool' | 'Swab';
export type Audience = 'women' | 'men' | 'seniors' | 'kids';

export interface ParameterGroup {
  name: string;
  parameters: string[];
}

export interface CatalogItem {
  id: string;
  slug: string;
  kind: ItemKind;
  name: string;
  description: string;
  mrp: number;
  price: number;
  parameterCount: number;
  groups: ParameterGroup[];
  /** Report turnaround in hours. */
  tatHours: number;
  samples: SampleType[];
  /** 0 = no fasting needed. */
  fastingHours: number;
  systems: string[];
  conditions: string[];
  audience: Audience[];
  whoShouldTake: string[];
  preparation: string[];
  popular?: boolean;
  seasonal?: boolean;
  featured?: boolean;
  badge?: string;
  rating?: number;
  bookings?: number;
}

export interface BodySystem {
  slug: string;
  name: string;
  icon: string;
  blurb: string;
}

export interface HealthCondition {
  slug: string;
  name: string;
  icon: string;
  blurb: string;
  tone: 'teal' | 'coral' | 'gold' | 'sand';
}

export interface AudienceTile {
  slug: Audience;
  name: string;
  blurb: string;
  startingAt: number;
  icon: string;
  /** Key areas the audience's checkups focus on. */
  focus: string[];
}

export interface Testimonial {
  name: string;
  city: string;
  rating: number;
  text: string;
  tag: string;
}

export interface Faq {
  q: string;
  a: string;
  category: 'Booking' | 'Collection' | 'Reports' | 'Payments' | 'General';
}

export type SortKey = 'popular' | 'price-asc' | 'price-desc' | 'tat' | 'discount';
