import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
  { path: 'tests', title: 'Lab tests', data: { kind: 'test' }, loadComponent: () => import('./features/catalog/catalog-list').then((m) => m.CatalogList) },
  { path: 'packages', title: 'Health checkups', data: { kind: 'package' }, loadComponent: () => import('./features/catalog/catalog-list').then((m) => m.CatalogList) },
  { path: 'tests/:slug', data: { kind: 'test' }, loadComponent: () => import('./features/catalog/item-detail').then((m) => m.ItemDetail) },
  { path: 'packages/:slug', data: { kind: 'package' }, loadComponent: () => import('./features/catalog/item-detail').then((m) => m.ItemDetail) },
  { path: 'search', title: 'Search', loadComponent: () => import('./features/search/search-results').then((m) => m.SearchResults) },
  { path: 'cart', title: 'Your cart', loadComponent: () => import('./features/cart/cart').then((m) => m.Cart) },
  { path: 'login', title: 'Log in', loadComponent: () => import('./features/auth/login').then((m) => m.Login) },
  { path: 'checkout', title: 'Checkout', canActivate: [authGuard], loadComponent: () => import('./features/checkout/checkout').then((m) => m.Checkout) },
  { path: 'booking/:id/confirmed', title: 'Booking confirmed', canActivate: [authGuard], loadComponent: () => import('./features/booking-confirmed/booking-confirmed').then((m) => m.BookingConfirmed) },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account-layout').then((m) => m.AccountLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'bookings' },
      { path: 'bookings', title: 'My bookings', loadComponent: () => import('./features/account/bookings').then((m) => m.Bookings) },
      { path: 'bookings/:id', title: 'Booking details', loadComponent: () => import('./features/account/booking-detail').then((m) => m.BookingDetail) },
      { path: 'reports', title: 'Reports', loadComponent: () => import('./features/account/reports').then((m) => m.Reports) },
      { path: 'reports/:id', title: 'Report', loadComponent: () => import('./features/account/report-detail').then((m) => m.ReportDetail) },
      { path: 'family', title: 'Family members', loadComponent: () => import('./features/account/family').then((m) => m.Family) },
      { path: 'addresses', title: 'Addresses', loadComponent: () => import('./features/account/addresses').then((m) => m.Addresses) },
      { path: 'profile', title: 'Profile', loadComponent: () => import('./features/account/profile').then((m) => m.Profile) },
    ],
  },
  { path: 'centres', title: 'Collection centres', loadComponent: () => import('./features/centres/centres').then((m) => m.Centres) },
  { path: 'faqs', title: 'FAQs', loadComponent: () => import('./features/faqs/faqs').then((m) => m.Faqs) },
  { path: 'about', title: 'About us', data: { page: 'about' }, loadComponent: () => import('./features/static-page/static-page').then((m) => m.StaticPage) },
  { path: 'contact', title: 'Contact', data: { page: 'contact' }, loadComponent: () => import('./features/static-page/static-page').then((m) => m.StaticPage) },
  { path: 'privacy', title: 'Privacy policy', data: { page: 'privacy' }, loadComponent: () => import('./features/static-page/static-page').then((m) => m.StaticPage) },
  { path: 'terms', title: 'Terms of service', data: { page: 'terms' }, loadComponent: () => import('./features/static-page/static-page').then((m) => m.StaticPage) },
  // Staff area (lazy; customers never download it): login, admin console, eMedic app.
  { path: 'staff', loadChildren: () => import('./staff/staff.routes').then((m) => m.STAFF_ROUTES) },
  { path: 'admin', loadChildren: () => import('./staff/staff.routes').then((m) => m.ADMIN_ROUTES) },
  { path: 'emedic', loadChildren: () => import('./staff/staff.routes').then((m) => m.EMEDIC_ROUTES) },
  { path: '**', title: 'Page not found', loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound) },
];
