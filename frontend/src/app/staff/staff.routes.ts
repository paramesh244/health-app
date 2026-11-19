import { Routes } from '@angular/router';
import { environment } from '../../environments/environment';
import { staffGuard, staffSignedIn } from './data/staff.guard';

/** IS_MOCK=true: the staff area has no data to show, so every staff URL explains that it needs the backend. */
const NEEDS_BACKEND: Routes = [
  { path: '**', title: 'Staff', loadComponent: () => import('./auth/needs-backend').then((m) => m.NeedsBackend) },
];

/** /staff/login and /staff/password (all staff roles). */
export const STAFF_ROUTES: Routes = environment.isMock ? NEEDS_BACKEND : [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', title: 'Staff sign in', loadComponent: () => import('./auth/staff-login').then((m) => m.StaffLogin) },
  { path: 'password', title: 'Change password', canActivate: [staffSignedIn], loadComponent: () => import('./auth/change-password').then((m) => m.ChangePassword) },
];

const SUPER = staffGuard('SUPER_ADMIN');

/** /admin — the admin console (ADMIN and SUPER_ADMIN; some pages SUPER_ADMIN only). */
export const ADMIN_ROUTES: Routes = environment.isMock ? NEEDS_BACKEND : [
  {
    path: '',
    canActivate: [staffGuard('SUPER_ADMIN', 'ADMIN')],
    loadComponent: () => import('./admin/admin-shell').then((m) => m.AdminShell),
    children: [
      { path: '', title: 'Dashboard', loadComponent: () => import('./admin/dashboard').then((m) => m.Dashboard) },
      { path: 'bookings', title: 'Bookings', loadComponent: () => import('./admin/bookings').then((m) => m.AdminBookings) },
      { path: 'bookings/:code', title: 'Booking', loadComponent: () => import('./admin/booking-detail').then((m) => m.AdminBookingDetail) },
      { path: 'emedics', title: 'eMedics', loadComponent: () => import('./admin/emedics').then((m) => m.AdminEmedics) },
      { path: 'customers', title: 'Customers', loadComponent: () => import('./admin/customers').then((m) => m.AdminCustomers) },
      { path: 'customers/:id', title: 'Customer', loadComponent: () => import('./admin/customer-detail').then((m) => m.AdminCustomerDetail) },
      { path: 'coupons', title: 'Coupons', loadComponent: () => import('./admin/coupons').then((m) => m.AdminCoupons) },
      { path: 'slots', title: 'Slots', loadComponent: () => import('./admin/slots').then((m) => m.AdminSlots) },
      { path: 'catalog', title: 'Catalog', canActivate: [SUPER], loadComponent: () => import('./admin/catalog').then((m) => m.AdminCatalog) },
      { path: 'catalog/new', title: 'New item', canActivate: [SUPER], loadComponent: () => import('./admin/catalog-edit').then((m) => m.AdminCatalogEdit) },
      { path: 'catalog/:id', title: 'Edit item', canActivate: [SUPER], loadComponent: () => import('./admin/catalog-edit').then((m) => m.AdminCatalogEdit) },
      { path: 'locations', title: 'Cities & centres', canActivate: [SUPER], loadComponent: () => import('./admin/locations').then((m) => m.AdminLocations) },
      { path: 'admins', title: 'Admins', canActivate: [SUPER], loadComponent: () => import('./admin/admins').then((m) => m.AdminAdmins) },
      { path: 'audit', title: 'Audit log', canActivate: [SUPER], loadComponent: () => import('./admin/audit').then((m) => m.AdminAudit) },
      { path: '**', redirectTo: '' },
    ],
  },
];

/** /emedic — the eMedic app (EMEDIC only). */
export const EMEDIC_ROUTES: Routes = environment.isMock ? NEEDS_BACKEND : [
  {
    path: '',
    canActivate: [staffGuard('EMEDIC')],
    loadComponent: () => import('./emedic/emedic-shell').then((m) => m.EmedicShell),
    children: [
      { path: '', title: 'My jobs', loadComponent: () => import('./emedic/jobs').then((m) => m.EmedicJobs) },
      { path: ':code', title: 'Job', loadComponent: () => import('./emedic/job-detail').then((m) => m.EmedicJobDetail) },
    ],
  },
];
