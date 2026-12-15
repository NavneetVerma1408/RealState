import { Routes } from '@angular/router';

import { adminGuard, guestGuard } from '../../core/guards/admin.guard';
import { AdminLayout } from '../../layouts/admin-layout/admin-layout';

/** Admin panel: client-rendered only (see app.routes.server.ts), protected by JWT. */
export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Admin Login',
    loadComponent: () => import('./login/login').then((m) => m.Login),
  },
  {
    path: '',
    component: AdminLayout,
    canActivate: [adminGuard],
    children: [
      {
        path: '',
        title: 'Dashboard',
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'properties',
        title: 'Properties',
        loadComponent: () =>
          import('./properties/property-list/admin-property-list').then((m) => m.AdminPropertyList),
      },
      {
        path: 'properties/new',
        title: 'Add Property',
        loadComponent: () =>
          import('./properties/property-form/property-form').then((m) => m.PropertyForm),
      },
      {
        path: 'properties/:id/edit',
        title: 'Edit Property',
        loadComponent: () =>
          import('./properties/property-form/property-form').then((m) => m.PropertyForm),
      },
      {
        path: 'featured',
        title: 'Featured Properties',
        loadComponent: () => import('./featured/featured').then((m) => m.Featured),
      },
      {
        path: 'enquiries',
        title: 'Enquiries',
        loadComponent: () => import('./enquiries/enquiries').then((m) => m.Enquiries),
      },
      {
        path: 'customers',
        title: 'Customers',
        loadComponent: () => import('./customers/customers').then((m) => m.Customers),
      },
      {
        path: 'categories',
        title: 'Categories',
        loadComponent: () => import('./categories/categories').then((m) => m.Categories),
      },
      {
        path: 'locations',
        title: 'Locations',
        loadComponent: () => import('./locations/locations').then((m) => m.Locations),
      },
      {
        path: 'budget-ranges',
        title: 'Budget Ranges',
        loadComponent: () => import('./budget-ranges/budget-ranges').then((m) => m.BudgetRanges),
      },
      {
        path: 'amenities',
        title: 'Amenities',
        loadComponent: () => import('./amenities/amenities').then((m) => m.Amenities),
      },
      {
        path: 'reports',
        title: 'Reports',
        loadComponent: () => import('./reports/reports').then((m) => m.Reports),
      },
      {
        path: 'settings',
        title: 'Website Settings',
        loadComponent: () => import('./settings/settings').then((m) => m.Settings),
      },
    ],
  },
];
