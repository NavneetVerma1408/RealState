import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.html',
})
export class AdminLayout {
  protected readonly auth = inject(AuthService);
  protected readonly sidebarOpen = signal(false);

  protected readonly nav = [
    { label: 'Dashboard', path: '/admin', exact: true },
    { label: 'Properties', path: '/admin/properties', exact: false },
    { label: 'Featured Properties', path: '/admin/featured', exact: false },
    { label: 'Enquiries', path: '/admin/enquiries', exact: false },
    { label: 'Customers', path: '/admin/customers', exact: false },
    { label: 'Categories', path: '/admin/categories', exact: false },
    { label: 'Locations', path: '/admin/locations', exact: false },
    { label: 'Budget Ranges', path: '/admin/budget-ranges', exact: false },
    { label: 'Amenities', path: '/admin/amenities', exact: false },
    { label: 'Reports', path: '/admin/reports', exact: false },
    { label: 'Website Settings', path: '/admin/settings', exact: false },
  ];
}
