import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AdminCityOption, AdminPropertyListItem, Category } from '../../../../core/models/admin.models';
import { PagedResult } from '../../../../core/models/api.models';
import { PROPERTY_STATUSES, PropertyStatus, statusLabel } from '../../../../core/models/property.models';
import { AdminApi } from '../../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../../core/utils/api.utils';
import { Pager } from '../../../../shared/components/pager/pager';
import { SelectField, SelectOption } from '../../../../shared/components/select/select';
import { MediaUrlPipe } from '../../../../shared/pipes/media-url.pipe';
import { PricePipe } from '../../../../shared/pipes/price.pipe';

const PAGE_SIZE = 20;

/** Properties: search / filter, quick featured toggle, edit and (soft) delete. */
@Component({
  selector: 'app-admin-property-list',
  host: { class: 'admin-page' },
  imports: [FormsModule, RouterLink, Pager, MediaUrlPipe, PricePipe, SelectField],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900">Properties</h1>
        <p class="text-sm text-slate-500">Published properties that are not sold appear on the website.</p>
      </div>
      <a routerLink="/admin/properties/new" class="btn-primary">Add property</a>
    </div>

    <div class="card mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <input class="form-input lg:col-span-2" placeholder="Search code or title" [(ngModel)]="filters.search" (keyup.enter)="load(1)" aria-label="Search" />
      <app-select ariaLabel="Status" emptyLabel="All statuses" [options]="statuses" [(ngModel)]="filters.status" (ngModelChange)="load(1)" />
      <app-select ariaLabel="Category" emptyLabel="All categories" [options]="categoryOptions()" [(ngModel)]="filters.categoryId" (ngModelChange)="load(1)" />
      <app-select ariaLabel="City" emptyLabel="All cities" [options]="cityOptions()" [(ngModel)]="filters.cityId" (ngModelChange)="load(1)" />
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <div class="admin-table-card mt-4">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">Property</th>
            <th class="px-4 py-3">Location</th>
            <th class="px-4 py-3 text-right">Price</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3 text-center">Featured</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (p of result()?.items ?? []; track p.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  @if (p.coverImageUrl) {
                    <img [src]="p.coverImageUrl | mediaUrl" alt="" class="h-10 w-14 rounded object-cover" />
                  } @else {
                    <span class="flex h-10 w-14 items-center justify-center rounded bg-slate-100 text-[10px] text-slate-400">No photo</span>
                  }
                  <div class="min-w-0">
                    <a [routerLink]="['/admin/properties', p.id, 'edit']" class="font-medium text-slate-900 hover:text-brand-700">{{ p.title }}</a>
                    <p class="text-xs text-slate-500">{{ p.propertyCode }} · {{ p.categoryName }} · {{ p.imageCount }} photo{{ p.imageCount === 1 ? '' : 's' }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">{{ p.localityName }}, {{ p.cityName }}</td>
              <td class="px-4 py-3 text-right font-medium">{{ p.price | price }}</td>
              <td class="px-4 py-3 space-x-1 whitespace-nowrap">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" [class]="statusClass(p.status)">{{ label(p.status) }}</span>
                @if (!p.isPublished) {
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">Draft</span>
                }
              </td>
              <td class="px-4 py-3 text-center">
                <button
                  type="button"
                  class="rounded p-1 transition"
                  [class]="p.isFeatured ? 'text-accent-500 hover:text-accent-600' : 'text-slate-300 hover:text-slate-500'"
                  [attr.aria-label]="p.isFeatured ? 'Remove from featured' : 'Add to featured'"
                  [attr.aria-pressed]="p.isFeatured"
                  [disabled]="busyId() === p.id"
                  (click)="toggleFeatured(p)"
                >
                  <svg class="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
                  </svg>
                </button>
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <a [routerLink]="['/admin/properties', p.id, 'edit']" class="font-medium text-brand-700 hover:underline">Edit</a>
                <button type="button" class="ml-4 font-medium text-red-600 hover:underline" (click)="remove(p)">Delete</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="6" class="px-4 py-10 text-center text-slate-500">
                @if (loading()) {
                  Loading…
                } @else {
                  No properties found. <a routerLink="/admin/properties/new" class="font-medium text-brand-700 hover:underline">Add the first one</a>.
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
  `,
})
export class AdminPropertyList {
  private readonly api = inject(AdminApi);

  protected readonly statuses = PROPERTY_STATUSES;
  protected readonly categories = signal<Category[]>([]);
  protected readonly cities = signal<AdminCityOption[]>([]);
  protected readonly categoryOptions = computed<SelectOption<number>[]>(() =>
    this.categories().map((c) => ({ value: c.id, label: c.name, indent: c.parentId !== null })),
  );
  protected readonly cityOptions = computed<SelectOption<number>[]>(() =>
    this.cities().map((c) => ({ value: c.id, label: c.name, hint: c.stateName })),
  );
  protected readonly result = signal<PagedResult<AdminPropertyListItem> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busyId = signal<number | null>(null);

  protected readonly filters = {
    search: '',
    status: null as PropertyStatus | null,
    categoryId: null as number | null,
    cityId: null as number | null,
  };

  constructor() {
    this.api.getCategories().subscribe({ next: (c) => this.categories.set(c) });
    this.api.getCityOptions().subscribe({ next: (c) => this.cities.set(c) });
    this.load(1);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.api
      .getProperties({ page, pageSize: PAGE_SIZE, ...this.filters, search: this.filters.search.trim() })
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

  protected label(status: PropertyStatus): string {
    return statusLabel(status);
  }

  protected statusClass(status: PropertyStatus): string {
    return status === 'Available'
      ? 'bg-green-50 text-green-700'
      : status === 'Sold'
        ? 'bg-red-50 text-red-700'
        : 'bg-amber-50 text-amber-700';
  }

  protected toggleFeatured(p: AdminPropertyListItem): void {
    this.busyId.set(p.id);
    this.error.set(null);
    this.api.setFeatured(p.id, !p.isFeatured).subscribe({
      next: () => {
        this.busyId.set(null);
        this.result.update((r) =>
          r ? { ...r, items: r.items.map((x) => (x.id === p.id ? { ...x, isFeatured: !p.isFeatured } : x)) } : r,
        );
      },
      error: (err) => {
        this.busyId.set(null);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected remove(p: AdminPropertyListItem): void {
    if (!confirm(`Delete "${p.title}" (${p.propertyCode})? It will be removed from the website; enquiries keep their history.`)) return;
    this.error.set(null);
    this.api.deleteProperty(p.id).subscribe({
      next: () => this.load(this.result()?.page ?? 1),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
