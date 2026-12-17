import { Routes } from '@angular/router';

import { PublicLayout } from '../../layouts/public-layout/public-layout';

const propertyList = () => import('./property-list/property-list').then((m) => m.PropertyList);

/**
 * SEO-friendly public URLs:
 *   /                                              Home
 *   /properties                                    All available properties
 *   /properties/:category                          Category listing, e.g. /properties/apartment
 *   /properties[/:category]/in/:city[/:locality]   Location listing, e.g. /properties/apartment/in/ghaziabad/sauryapur
 *                                                  (see core/utils/listing.utils.ts; other filters are query params)
 *   /property/:slug                                Property details, e.g. /property/3-bhk-apartment-baner-pune-re1001
 *   /about-us, /contact-us
 */
export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', loadComponent: () => import('./home/home').then((m) => m.Home) },
      { path: 'properties', loadComponent: propertyList },
      { path: 'properties/in/:city', loadComponent: propertyList },
      { path: 'properties/in/:city/:locality', loadComponent: propertyList },
      { path: 'properties/:category', loadComponent: propertyList },
      { path: 'properties/:category/in/:city', loadComponent: propertyList },
      { path: 'properties/:category/in/:city/:locality', loadComponent: propertyList },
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
