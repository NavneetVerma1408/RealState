import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, interval, merge } from 'rxjs';

import { AdminInbox } from '../../core/services/admin-inbox.service';
import { AuthService } from '../../core/services/auth.service';

/** How often the "needs attention" badge is refreshed while the panel is open. */
const INBOX_REFRESH_MS = 60_000;

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.html',
})
export class AdminLayout {
  protected readonly auth = inject(AuthService);
  protected readonly inbox = inject(AdminInbox);
  protected readonly sidebarOpen = signal(false);

  protected readonly nav = [
    { label: 'Dashboard', path: '/admin', exact: true },
    { label: 'Properties', path: '/admin/properties', exact: false },
    { label: 'Featured Properties', path: '/admin/featured', exact: false },
    { label: 'Enquiries', path: '/admin/enquiries', exact: false, badge: true },
    { label: 'Customers', path: '/admin/customers', exact: false },
    { label: 'Categories', path: '/admin/categories', exact: false },
    { label: 'Locations', path: '/admin/locations', exact: false },
    { label: 'Budget Ranges', path: '/admin/budget-ranges', exact: false },
    { label: 'Amenities', path: '/admin/amenities', exact: false },
    { label: 'Reports', path: '/admin/reports', exact: false },
    { label: 'Website Settings', path: '/admin/settings', exact: false },
  ];

  /** Optional: the first NavigationEnd fires before this layout's view exists. */
  private readonly content = viewChild<ElementRef<HTMLElement>>('content');

  constructor() {
    // The content area (not the window) scrolls: start each page at its top.
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.content()?.nativeElement.scrollTo({ top: 0 }));

    // Badge: new enquiries + unread contact messages, refreshed on navigation and every minute.
    this.inbox.refresh();
    merge(inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)), interval(INBOX_REFRESH_MS))
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.inbox.refresh());
  }
}
