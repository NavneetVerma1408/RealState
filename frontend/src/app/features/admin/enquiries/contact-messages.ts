import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { PagedResult } from '../../../core/models/api.models';
import { ContactMessage } from '../../../core/models/enquiry.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { AdminInbox } from '../../../core/services/admin-inbox.service';
import { apiErrorMessage, formatPhone, telHref, timeAgo, whatsappHref } from '../../../core/utils/api.utils';
import { Pager } from '../../../shared/components/pager/pager';

const PAGE_SIZE = 20;

/** Contact Us messages: read / unread, reply by phone, WhatsApp or email, delete. */
@Component({
  selector: 'app-contact-messages',
  host: { class: 'admin-page' },
  imports: [FormsModule, DatePipe, Pager],
  template: `
    <div class="card grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <input
        class="form-input"
        type="search"
        placeholder="Name, phone, email or text"
        aria-label="Search messages"
        [ngModel]="search()"
        (ngModelChange)="search.set($event)"
        (keyup.enter)="load(1)"
        (search)="load(1)"
      />
      <div class="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1" role="radiogroup" aria-label="Show">
        @for (f of filters; track f.label) {
          <button
            type="button"
            role="radio"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition"
            [class]="isRead() === f.value ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
            [attr.aria-checked]="isRead() === f.value"
            (click)="isRead.set(f.value); load(1)"
          >
            {{ f.label }}
          </button>
        }
      </div>
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <div class="admin-table-card mt-4" [class.opacity-60]="loading() && result()">
      <div class="admin-table-scroll">
      <ul class="divide-y divide-slate-100">
        @for (m of result()?.items ?? []; track m.id) {
          <li [class.bg-blue-50]="!m.isRead">
            <button type="button" class="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-slate-50" [attr.aria-expanded]="expanded() === m.id" (click)="toggle(m)">
              <span class="mt-1.5 size-2 shrink-0 rounded-full" [class]="m.isRead ? 'bg-transparent' : 'bg-blue-500'" [attr.aria-label]="m.isRead ? null : 'Unread'"></span>
              <span class="min-w-0 flex-1">
                <span class="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span class="text-slate-900" [class.font-semibold]="!m.isRead" [class.font-medium]="m.isRead">
                    {{ m.fullName }}
                    @if (m.subject) {
                      <span class="font-normal text-slate-500">· {{ m.subject }}</span>
                    }
                  </span>
                  <span class="text-xs text-slate-400" [title]="(m.createdAt | date: 'd MMM y, h:mm a') ?? ''">{{ ago(m.createdAt) }}</span>
                </span>
                <span class="mt-0.5 block text-sm text-slate-600" [class.line-clamp-1]="expanded() !== m.id" [class.whitespace-pre-line]="expanded() === m.id">{{ m.message }}</span>
              </span>
            </button>

            @if (expanded() === m.id) {
              <div class="flex flex-wrap items-center gap-2 px-4 pb-4 pl-9">
                <span class="mr-2 text-sm text-slate-600">{{ phone(m.phone) }}@if (m.email) { · {{ m.email }} }</span>
                <a [href]="tel(m.phone)" class="action-btn">Call</a>
                <a [href]="whatsapp(m)" target="_blank" rel="noopener" class="action-btn">WhatsApp</a>
                @if (m.email) {
                  <a [href]="'mailto:' + m.email + '?subject=' + encode('Re: ' + (m.subject || 'Your message'))" class="action-btn">Email</a>
                }
                <span class="flex-1"></span>
                <button type="button" class="action-btn" [disabled]="busyId() === m.id" (click)="setRead(m, !m.isRead)">Mark as {{ m.isRead ? 'unread' : 'read' }}</button>
                <button type="button" class="action-btn text-red-600 hover:border-red-300 hover:text-red-700" [disabled]="busyId() === m.id" (click)="remove(m)">Delete</button>
              </div>
            }
          </li>
        } @empty {
          <li class="px-4 py-12 text-center text-sm text-slate-500">
            {{ loading() ? 'Loading…' : search() || isRead() !== null ? 'No messages match.' : 'No messages yet. Messages sent from the Contact Us page appear here.' }}
          </li>
        }
      </ul>
      </div>
      @if (result(); as r) {
        <app-pager [page]="r.page" [pageSize]="r.pageSize" [totalCount]="r.totalCount" [totalPages]="r.totalPages" (pageChange)="load($event)" />
      }
    </div>
  `,
  styles: `
    .action-btn {
      display: inline-flex;
      align-items: center;
      border-radius: 0.5rem;
      border: 1px solid #e2e8f0;
      background: white;
      padding: 0.3rem 0.75rem;
      font-size: 0.8125rem;
      font-weight: 500;
      color: #334155;
      transition: all 150ms;
    }
    .action-btn:hover {
      border-color: #78bba9;
      color: #1d5347;
    }
    .action-btn:disabled {
      opacity: 0.5;
    }
  `,
})
export class ContactMessages {
  private readonly api = inject(AdminApi);
  private readonly inbox = inject(AdminInbox);

  protected readonly filters: { label: string; value: boolean | null }[] = [
    { label: 'All', value: null },
    { label: 'Unread', value: false },
    { label: 'Read', value: true },
  ];

  protected readonly search = signal('');
  protected readonly isRead = signal<boolean | null>(null);
  protected readonly result = signal<PagedResult<ContactMessage> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly expanded = signal<number | null>(null);
  protected readonly busyId = signal<number | null>(null);
  private page = 1;

  protected readonly tel = telHref;
  protected readonly phone = formatPhone;
  protected readonly ago = (value: string) => timeAgo(value);
  protected readonly encode = encodeURIComponent;

  constructor() {
    this.load(1);
  }

  protected load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.error.set(null);
    this.api.getContactMessages({ page, pageSize: PAGE_SIZE, search: this.search().trim(), isRead: this.isRead() }).subscribe({
      next: (r) => {
        this.result.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected whatsapp(m: ContactMessage): string {
    return whatsappHref(m.phone, `Hi ${m.fullName.split(' ')[0]}, thank you for contacting us.`);
  }

  /** Opening an unread message marks it as read. */
  protected toggle(m: ContactMessage): void {
    const opening = this.expanded() !== m.id;
    this.expanded.set(opening ? m.id : null);
    if (opening && !m.isRead) this.setRead(m, true);
  }

  protected setRead(m: ContactMessage, isRead: boolean): void {
    this.busyId.set(m.id);
    this.api.setContactMessageRead(m.id, isRead).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.replace(updated);
        this.inbox.refresh();
      },
      error: (err) => {
        this.busyId.set(null);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected remove(m: ContactMessage): void {
    if (!confirm(`Delete the message from ${m.fullName}?`)) return;
    this.busyId.set(m.id);
    this.api.deleteContactMessage(m.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.expanded.set(null);
        this.load();
        this.inbox.refresh();
      },
      error: (err) => {
        this.busyId.set(null);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  private replace(updated: ContactMessage): void {
    this.result.update((r) => (r ? { ...r, items: r.items.map((x) => (x.id === updated.id ? updated : x)) } : r));
  }
}
