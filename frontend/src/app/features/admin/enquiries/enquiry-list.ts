import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { PagedResult } from '../../../core/models/api.models';
import {
  AdminEnquiryType,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  Enquiry,
  EnquiryStatus,
  enquiryStatusLabel,
  enquiryStatusTone,
  enquiryTypeLabel,
} from '../../../core/models/enquiry.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { AdminInbox } from '../../../core/services/admin-inbox.service';
import { apiErrorMessage, formatPhone, telHref, timeAgo } from '../../../core/utils/api.utils';
import { Modal } from '../../../shared/components/modal/modal';
import { Pager } from '../../../shared/components/pager/pager';
import { SelectField, SelectOption } from '../../../shared/components/select/select';
import { EnquiryCreate } from './enquiry-create';
import { EnquiryDetail } from './enquiry-detail';

const PAGE_SIZE = 20;

/** Property enquiries: status tabs, filters, table; detail and "add enquiry" dialogs. */
@Component({
  selector: 'app-enquiry-list',
  host: { class: 'admin-page' },
  imports: [FormsModule, DatePipe, Modal, Pager, SelectField, EnquiryDetail, EnquiryCreate],
  template: `
    <!-- Status tabs with counts -->
    <div class="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by status">
      <button type="button" role="tab" class="status-pill" [class.is-active]="status() === null" [attr.aria-selected]="status() === null" (click)="setStatus(null)">
        All <span class="count">{{ inbox.summary()?.total ?? '–' }}</span>
      </button>
      @for (s of statuses; track s.value) {
        <button type="button" role="tab" class="status-pill" [class.is-active]="status() === s.value" [attr.aria-selected]="status() === s.value" (click)="setStatus(s.value)">
          {{ s.label }} <span class="count">{{ inbox.summary()?.byStatus?.[s.value] ?? '–' }}</span>
        </button>
      }
    </div>

    <!-- Filters -->
    <div class="card mt-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
      <input
        class="form-input"
        type="search"
        placeholder="Name, phone, email or property"
        aria-label="Search"
        [ngModel]="search()"
        (ngModelChange)="search.set($event)"
        (keyup.enter)="load(1)"
        (search)="load(1)"
      />
      <app-select ariaLabel="Type" emptyLabel="All types" [options]="typeOptions" [ngModel]="type()" (ngModelChange)="type.set($event); load(1)" />
      <input class="form-input" type="date" aria-label="Received from" title="Received from" [ngModel]="from()" (ngModelChange)="from.set($event); load(1)" />
      <input class="form-input" type="date" aria-label="Received until" title="Received until" [ngModel]="to()" (ngModelChange)="to.set($event); load(1)" />
      <button type="button" class="btn-outline" [disabled]="!hasFilters()" (click)="clearFilters()">Clear</button>
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <!-- Table -->
    <div class="admin-table-card mt-4">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">Received</th>
            <th class="px-4 py-3">Customer</th>
            <th class="px-4 py-3">Property</th>
            <th class="px-4 py-3">Request</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100" [class.opacity-60]="loading() && result()">
          @for (e of result()?.items ?? []; track e.id) {
            <tr class="cursor-pointer transition hover:bg-slate-50" [class.bg-blue-50]="e.status === 'New'" (click)="openDetail(e.id)">
              <td class="px-4 py-3 whitespace-nowrap">
                <span class="flex items-center gap-2">
                  @if (e.status === 'New') {
                    <span class="size-2 rounded-full bg-blue-500" aria-label="New"></span>
                  }
                  <span [title]="(e.createdAt | date: 'd MMM y, h:mm a') ?? ''">{{ ago(e.createdAt) }}</span>
                </span>
                <span class="block text-xs text-slate-400">{{ e.source ?? '—' }}</span>
              </td>
              <td class="px-4 py-3">
                <span class="font-medium text-slate-900">{{ e.customer.fullName }}</span>
                <a [href]="tel(e.customer.phone)" class="block text-xs text-slate-500 hover:text-brand-700" (click)="$event.stopPropagation()">{{ phone(e.customer.phone) }}</a>
              </td>
              <td class="max-w-xs px-4 py-3">
                <span class="block truncate font-medium text-slate-800">{{ e.property.title }}</span>
                <span class="block truncate text-xs text-slate-500">
                  {{ e.property.propertyCode }} · {{ e.property.localityName }}, {{ e.property.cityName }}
                  @if (e.property.isDeleted) {
                    <span class="ml-1 rounded bg-red-50 px-1 text-red-600">Deleted</span>
                  }
                </span>
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                {{ typeLabel(e.type) }}
                @if (e.preferredVisitDate) {
                  <span class="block text-xs text-violet-700">Visit {{ e.preferredVisitDate | date: 'EEE, d MMM' }}</span>
                }
              </td>
              <td class="px-4 py-3">
                <span class="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset" [class]="tone(e.status)">{{ statusLabel(e.status) }}</span>
              </td>
              <td class="px-4 py-3 text-right">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="$event.stopPropagation(); openDetail(e.id)">Open</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="6" class="px-4 py-12 text-center text-slate-500">
                @if (loading()) {
                  Loading…
                } @else if (hasFilters() || status()) {
                  No enquiries match these filters.
                  <button type="button" class="font-medium text-brand-700 hover:underline" (click)="clearFilters(true)">Show all</button>
                } @else {
                  No enquiries yet. Enquiries from the website appear here automatically.
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
      </div>
      @if (result(); as r) {
        <app-pager [page]="r.page" [pageSize]="r.pageSize" [totalCount]="r.totalCount" [totalPages]="r.totalPages" (pageChange)="load($event)" />
      }
    </div>

    @if (detailId(); as id) {
      <app-modal title="Enquiry" [wide]="true" (closed)="closeDetail()">
        <app-enquiry-detail [enquiryId]="id" (changed)="onChanged()" (deleted)="onDeleted()" />
      </app-modal>
    }

    @if (creating()) {
      <app-modal title="Add enquiry" [wide]="true" (closed)="creating.set(false)">
        <app-enquiry-create (created)="onCreated($event)" (cancelled)="creating.set(false)" />
      </app-modal>
    }
  `,
  styles: `
    .status-pill {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      gap: 0.5rem;
      border-radius: 9999px;
      border: 1px solid #e2e8f0;
      background: white;
      padding: 0.375rem 0.875rem;
      font-size: 0.875rem;
      font-weight: 500;
      color: #334155;
      transition: all 150ms;
    }
    .status-pill:hover {
      border-color: #78bba9;
    }
    .status-pill.is-active {
      border-color: #236757;
      background: #236757;
      color: white;
    }
    .count {
      border-radius: 9999px;
      background: #f1f5f9;
      padding: 0 0.4rem;
      font-size: 0.75rem;
      color: #64748b;
    }
    .is-active .count {
      background: rgb(255 255 255 / 0.2);
      color: white;
    }
  `,
})
export class EnquiryList {
  /** Enquiry to open on arrival (?open=id). */
  readonly openId = input<number | undefined>();

  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  protected readonly inbox = inject(AdminInbox);

  protected readonly statuses = ENQUIRY_STATUSES;
  protected readonly typeOptions: SelectOption<AdminEnquiryType>[] = ENQUIRY_TYPES;

  protected readonly status = signal<EnquiryStatus | null>(null);
  protected readonly search = signal('');
  protected readonly type = signal<AdminEnquiryType | null>(null);
  protected readonly from = signal('');
  protected readonly to = signal('');

  protected readonly result = signal<PagedResult<Enquiry> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly detailId = signal<number | null>(null);
  protected readonly creating = signal(false);
  private page = 1;

  protected readonly statusLabel = enquiryStatusLabel;
  protected readonly typeLabel = enquiryTypeLabel;
  protected readonly tone = enquiryStatusTone;
  protected readonly tel = telHref;
  protected readonly phone = formatPhone;
  protected readonly ago = (value: string) => timeAgo(value);

  constructor() {
    this.load(1);
    effect(() => {
      const id = this.openId();
      if (id) untracked(() => this.detailId.set(id));
    });
  }

  protected hasFilters(): boolean {
    return !!(this.search().trim() || this.type() || this.from() || this.to());
  }

  load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.error.set(null);
    this.api
      .getEnquiries({
        page,
        pageSize: PAGE_SIZE,
        status: this.status(),
        search: this.search().trim(),
        type: this.type(),
        from: this.from() || null,
        to: this.to() || null,
      })
      .subscribe({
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

  protected setStatus(status: EnquiryStatus | null): void {
    this.status.set(status);
    this.load(1);
  }

  protected clearFilters(includeStatus = false): void {
    this.search.set('');
    this.type.set(null);
    this.from.set('');
    this.to.set('');
    if (includeStatus) this.status.set(null);
    this.load(1);
  }

  /** Called by the page header button. */
  openCreate(): void {
    this.creating.set(true);
  }

  protected openDetail(id: number): void {
    this.detailId.set(id);
  }

  protected closeDetail(): void {
    this.detailId.set(null);
    // Drop ?open= so a refresh does not reopen it.
    if (this.openId()) this.router.navigate([], { queryParams: { open: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected onChanged(): void {
    this.load();
    this.inbox.refresh();
  }

  protected onDeleted(): void {
    this.closeDetail();
    this.load();
    this.inbox.refresh();
  }

  protected onCreated(enquiry: Enquiry): void {
    this.creating.set(false);
    this.load(1);
    this.inbox.refresh();
    this.detailId.set(enquiry.id);
  }
}
