import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { StaffSession, homeFor } from './staff-session';
import { StaffRole } from './staff.models';

/**
 * Staff pages: signed in, password already changed, and one of `roles`. Anyone else is sent to the staff login,
 * the password page, or their own home (an eMedic opening /admin lands on /emedic).
 */
export const staffGuard = (...roles: StaffRole[]): CanActivateFn => (_route, state) => {
  const session = inject(StaffSession);
  const router = inject(Router);
  const staff = session.staff();
  if (!staff) return router.createUrlTree(['/staff/login'], { queryParams: { returnUrl: state.url } });
  if (staff.mustChangePassword) return router.createUrlTree(['/staff/password']);
  return roles.includes(staff.role) || router.parseUrl(homeFor(staff.role));
};

/** The password page needs a session (forced change or voluntary). */
export const staffSignedIn: CanActivateFn = () =>
  !!inject(StaffSession).staff() || inject(Router).createUrlTree(['/staff/login']);
