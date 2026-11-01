import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface Brand {
  name: string;
  initial: string;
  tagline: string;
  supportPhone: string;
  supportEmail: string;
  whatsappNumber: string;
  whatsappUrl: (message?: string) => string;
}

export function createBrand(): Brand {
  const name = environment.brandName.trim() || 'Vitalis Labs';
  return {
    name,
    initial: name.charAt(0).toUpperCase(),
    tagline: environment.brandTagline,
    supportPhone: environment.supportPhone,
    supportEmail: environment.supportEmail,
    whatsappNumber: environment.whatsappNumber,
    whatsappUrl: (message = '') =>
      `https://wa.me/${environment.whatsappNumber}${message ? `?text=${encodeURIComponent(message)}` : ''}`,
  };
}

export const BRAND = new InjectionToken<Brand>('BRAND', { providedIn: 'root', factory: createBrand });
