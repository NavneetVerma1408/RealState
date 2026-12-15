import { Injectable, computed, inject, signal } from '@angular/core';

import { EnquirySummary } from '../models/enquiry.models';
import { AdminApi } from './admin-api.service';

/**
 * Enquiry counts for the admin panel: per-status totals (status tabs) and the
 * "needs attention" badge in the sidebar (new enquiries + unread contact messages).
 */
@Injectable({ providedIn: 'root' })
export class AdminInbox {
  private readonly api = inject(AdminApi);

  readonly summary = signal<EnquirySummary | null>(null);
  readonly newEnquiries = computed(() => this.summary()?.byStatus.New ?? 0);
  readonly unreadMessages = computed(() => this.summary()?.unreadMessages ?? 0);
  readonly attention = computed(() => this.newEnquiries() + this.unreadMessages());

  refresh(): void {
    this.api.getEnquirySummary().subscribe({
      next: (summary) => this.summary.set(summary),
      error: () => {
        /* keep the last known counts; the badge is informational */
      },
    });
  }
}
