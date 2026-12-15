import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AdminInbox } from '../../../core/services/admin-inbox.service';
import { ContactMessages } from './contact-messages';
import { EnquiryList } from './enquiry-list';

/**
 * Enquiries: property enquiries (website form + logged by the team) and Contact Us messages.
 * Query params: ?tab=messages, ?open=<enquiryId> (opens that enquiry, e.g. from a customer's history).
 */
@Component({
  selector: 'app-enquiries',
  host: { class: 'admin-page' },
  imports: [RouterLink, EnquiryList, ContactMessages],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900">Enquiries</h1>
        <p class="text-sm text-slate-500">Follow up on property enquiries and messages from the website.</p>
      </div>
      @if (activeTab() === 'enquiries') {
        <button type="button" class="btn-primary" (click)="list.openCreate()">Add enquiry</button>
      }
    </div>

    <div class="mt-6 flex gap-1 border-b border-slate-200" role="tablist">
      @for (t of tabs; track t.id) {
        <a
          role="tab"
          [routerLink]="[]"
          [queryParams]="{ tab: t.id === 'enquiries' ? null : t.id, open: null }"
          class="-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition"
          [class]="activeTab() === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'"
          [attr.aria-selected]="activeTab() === t.id"
        >
          {{ t.label }}
          @if (t.id === 'enquiries' && inbox.newEnquiries()) {
            <span class="rounded-full bg-blue-100 px-1.5 text-xs font-semibold text-blue-700">{{ inbox.newEnquiries() }} new</span>
          }
          @if (t.id === 'messages' && inbox.unreadMessages()) {
            <span class="rounded-full bg-blue-100 px-1.5 text-xs font-semibold text-blue-700">{{ inbox.unreadMessages() }} unread</span>
          }
        </a>
      }
    </div>

    <div class="admin-page mt-6">
      <!-- Kept alive across tab switches so filters are not lost. -->
      <app-enquiry-list #list [hidden]="activeTab() !== 'enquiries'" [openId]="open()" />
      @if (activeTab() === 'messages') {
        <app-contact-messages />
      }
    </div>
  `,
})
export class Enquiries {
  /** Query params (withComponentInputBinding). */
  readonly tab = input<string>();
  readonly open = input(undefined, { transform: (v: unknown) => (v ? numberAttribute(v) : undefined) });

  protected readonly inbox = inject(AdminInbox);
  protected readonly tabs = [
    { id: 'enquiries', label: 'Property enquiries' },
    { id: 'messages', label: 'Contact messages' },
  ] as const;
  protected readonly activeTab = computed(() => (this.tab() === 'messages' ? 'messages' : 'enquiries'));
}
