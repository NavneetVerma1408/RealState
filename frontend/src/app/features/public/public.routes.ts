import { Routes } from '@angular/router';

import { PublicLayout } from '../../layouts/public-layout/public-layout';

/**
 * SEO-friendly public URLs:
 *   /                          Home
 *   /properties                All available properties (filters via query params)
 *   /properties/:category      Category listing, e.g. /properties/apartment
 *   /property/:slug            Property details, e.g. /property/3-bhk-apartment-baner-pune-re1001
 *   /about-us, /contact-us
 */
export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', loadComponent: () => import('./home/home').then((m) => m.Home) },
      {
        path: 'properties',
        loadComponent: () => import('./property-list/property-list').then((m) => m.PropertyList),
      },
      {
        path: 'properties/:category',
        loadComponent: () => import('./property-list/property-list').then((m) => m.PropertyList),
      },
      {
        path: 'property/:slug',
        loadComponent: () =>
          import('./property-detail/property-detail').then((m) => m.PropertyDetailPage),
      },
      { path: 'about-us', loadComponent: () => import('./about/about').then((m) => m.About) },
      { path: 'contact-us', loadComponent: () => import('./contact/contact').then((m) => m.Contact) },
      { path: '**', loadComponent: () => import('./not-found/not-found').then((m) => m.NotFound) },
    ],
  },
];
