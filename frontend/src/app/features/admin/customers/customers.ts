import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, numberAttribute, signal, untracked } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { PagedResult } from '../../../core/models/api.models';
import {
  CustomerDetail,
  CustomerListItem,
  enquiryStatusLabel,
  enquiryStatusTone,
  enquiryTypeLabel,
} from '../../../core/models/enquiry.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage, formatPhone, telHref, timeAgo, whatsappHref } from '../../../core/utils/api.utils';
import { Modal } from '../../../shared/components/modal/modal';
import { Pager } from '../../../shared/components/pager/pager';

const PAGE_SIZE = 20;

/**
 * Customers are created automatically from enquiries (matched on phone number).
 * The team can correct their details, keep notes and see every enquiry. ?open=<id> opens one.
 */
@Component({
  selector: 'app-customers',
  host: { class: 'admin-page' },
  imports: [FormsModule, ReactiveFormsModule, RouterLink, DatePipe, Modal, Pager],
  template: `
    <div>
      <h1 class="text-2xl font-semibold text-slate-900">Customers</h1>
      <p class="text-sm text-slate-500">Everyone who has enquired. Customers are matched on their phone number.</p>
    </div>

    <div class="card mt-6 p-4">
      <input
        class="form-input"
        type="search"
        placeholder="Search by name, phone or email"
        aria-label="Search customers"
        [ngModel]="search()"
        (ngModelChange)="search.set($event)"
        (keyup.enter)="load(1)"
        (search)="load(1)"
      />
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <div class="admin-table-card mt-4">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">Customer</th>
            <th class="px-4 py-3">Phone</th>
            <th class="px-4 py-3">City</th>
            <th class="px-4 py-3 text-center">Enquiries</th>
            <th class="px-4 py-3">Last enquiry</th>
            <th class="px-4 py-3"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100" [class.opacity-60]="loading() && result()">
          @for (c of result()?.items ?? []; track c.id) {
            <tr class="cursor-pointer hover:bg-slate-50" (click)="openId.set(c.id)">
              <td class="px-4 py-3">
                <span class="font-medium text-slate-900">{{ c.fullName }}</span>
                @if (c.email) {
                  <span class="block text-xs text-slate-500">{{ c.email }}</span>
                }
              </td>
              <td class="px-4 py-3 whitespace-nowrap"><a [href]="tel(c.phone)" class="hover:text-brand-700" (click)="$event.stopPropagation()">{{ phone(c.phone) }}</a></td>
              <td class="px-4 py-3">{{ c.city ?? '—' }}</td>
              <td class="px-4 py-3 text-center">
                <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{{ c.enquiryCount }}</span>
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-slate-600">{{ c.lastEnquiryAt ? ago(c.lastEnquiryAt) : '—' }}</td>
              <td class="px-4 py-3 text-right">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="$event.stopPropagation(); openId.set(c.id)">Open</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="6" class="px-4 py-12 text-center text-slate-500">
                {{ loading() ? 'Loading…' : search() ? 'No customers match.' : 'No customers yet. They are added automatically when someone enquires.' }}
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

    @if (openId()) {
      <app-modal [title]="detail()?.fullName ?? 'Customer'" [wide]="true" (closed)="close()">
        @if (detailError()) {
          <p class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ detailError() }}</p>
        } @else if (detail(); as d) {
          <div class="flex flex-wrap gap-2">
            <a [href]="tel(d.phone)" class="btn-outline py-1.5">Call</a>
            <a [href]="whatsapp(d)" target="_blank" rel="noopener" class="btn-outline py-1.5">WhatsApp</a>
            @if (d.email) {
              <a [href]="'mailto:' + d.email" class="btn-outline py-1.5">Email</a>
            }
            <span class="ml-auto self-center text-xs text-slate-400">Customer since {{ d.createdAt | date: 'd MMM y' }}</span>
          </div>

          <form class="mt-5 grid gap-4 sm:grid-cols-2" [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div>
              <label class="form-label" for="cu-name">Name *</label>
              <input id="cu-name" class="form-input" formControlName="fullName" />
            </div>
            <div>
              <label class="form-label" for="cu-phone">Phone *</label>
              <input id="cu-phone" class="form-input" type="tel" formControlName="phone" />
            </div>
            <div>
              <label class="form-label" for="cu-email">Email</label>
              <input id="cu-email" class="form-input" type="email" formControlName="email" />
            </div>
            <div>
              <label class="form-label" for="cu-city">City</label>
              <input id="cu-city" class="form-input" formControlName="city" placeholder="Where they live or want to buy" />
            </div>
            <div class="sm:col-span-2">
              <label class="form-label" for="cu-notes">Notes</label>
              <textarea id="cu-notes" class="form-input" rows="2" formControlName="notes" placeholder="Budget, preferences, best time to call…"></textarea>
            </div>
            @if (saveError()) {
              <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2" role="alert">{{ saveError() }}</p>
            }
            <div class="flex items-center justify-end gap-3 sm:col-span-2">
              @if (saved()) {
                <span class="text-sm text-emerald-700" role="status">Saved ✓</span>
              }
              <button type="submit" class="btn-primary" [disabled]="saving() || form.pristine">{{ saving() ? 'Saving…' : 'Save customer' }}</button>
            </div>
          </form>

          <h3 class="mt-6 border-t border-slate-200 pt-5 font-semibold text-slate-900">Enquiries ({{ d.enquiries.length }})</h3>
          <ul class="mt-3 space-y-2">
            @for (e of d.enquiries; track e.id) {
              <li>
                <a
                  [routerLink]="['/admin/enquiries']"
                  [queryParams]="{ open: e.id }"
                  class="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-200 px-4 py-3 text-sm transition hover:border-brand-300 hover:bg-slate-50"
                >
                  <span class="min-w-0 flex-1">
                    <span class="block truncate font-medium text-slate-900">{{ e.property.propertyCode }} · {{ e.property.title }}</span>
                    <span class="text-xs text-slate-500">{{ typeLabel(e.type) }} · {{ e.createdAt | date: 'd MMM y' }}@if (e.source) { · {{ e.source }} }</span>
                  </span>
                  <span class="rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset" [class]="tone(e.status)">{{ statusLabel(e.status) }}</span>
                </a>
              </li>
            } @empty {
              <li class="text-sm text-slate-500">No enquiries.</li>
            }
          </ul>
        } @else {
          <div class="h-48 animate-pulse rounded-xl bg-slate-100" aria-busy="true"></div>
        }
      </app-modal>
    }
  `,
})
export class Customers {
  /** ?open=<customerId> (e.g. from an enquiry). */
  readonly open = input(undefined, { transform: (v: unknown) => (v ? numberAttribute(v) : undefined) });

  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  protected readonly search = signal('');
  protected readonly result = signal<PagedResult<CustomerListItem> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly openId = signal<number | null>(null);
  protected readonly detail = signal<CustomerDetail | null>(null);
  protected readonly detailError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly saveError = signal<string | null>(null);
  private page = 1;

  protected readonly tel = telHref;
  protected readonly phone = formatPhone;
  protected readonly ago = (value: string) => timeAgo(value);
  protected readonly statusLabel = enquiryStatusLabel;
  protected readonly typeLabel = enquiryTypeLabel;
  protected readonly tone = enquiryStatusTone;

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9\s\-()]{7,20}$/)]],
    email: ['', [Validators.email, Validators.maxLength(200)]],
    city: ['', Validators.maxLength(100)],
    notes: ['', Validators.maxLength(2000)],
  });

  constructor() {
    this.load(1);

    effect(() => {
      const id = this.open();
      if (id) untracked(() => this.openId.set(id));
    });

    // Load the customer whenever the dialog opens on another one.
    effect(() => {
      const id = this.openId();
      if (id) untracked(() => this.loadDetail(id));
    });
  }

  protected load(page = this.page): void {
    this.page = page;
    this.loading.set(true);
    this.error.set(null);
    this.api.getCustomers({ page, pageSize: PAGE_SIZE, search: this.search().trim() }).subscribe({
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

  private loadDetail(id: number): void {
    this.detail.set(null);
    this.detailError.set(null);
    this.saveError.set(null);
    this.saved.set(false);
    this.api.getCustomer(id).subscribe({
      next: (d) => this.applyDetail(d),
      error: (err) => this.detailError.set(err.status === 404 ? 'This customer no longer exists.' : apiErrorMessage(err)),
    });
  }

  private applyDetail(d: CustomerDetail): void {
    this.detail.set(d);
    this.form.reset({ fullName: d.fullName, phone: d.phone, email: d.email ?? '', city: d.city ?? '', notes: d.notes ?? '' });
  }

  protected whatsapp(d: CustomerDetail): string {
    return whatsappHref(d.phone, `Hi ${d.fullName.split(' ')[0]}, `);
  }

  protected save(): void {
    const d = this.detail();
    if (!d) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saveError.set('Enter a name and a valid phone number.');
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.saveError.set(null);
    this.api
      .updateCustomer(d.id, {
        fullName: v.fullName.trim(),
        phone: v.phone.trim(),
        email: v.email.trim() || null,
        city: v.city.trim() || null,
        notes: v.notes.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.applyDetail(updated);
          this.saved.set(true);
          setTimeout(() => this.saved.set(false), 2500);
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.saveError.set(apiErrorMessage(err));
        },
      });
  }

  protected close(): void {
    this.openId.set(null);
    if (this.open()) this.router.navigate([], { queryParams: { open: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
