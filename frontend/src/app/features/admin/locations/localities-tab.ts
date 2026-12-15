import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';

import { AdminCityOption, Locality } from '../../../core/models/admin.models';
import { PagedResult } from '../../../core/models/api.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { Modal } from '../../../shared/components/modal/modal';
import { Pager } from '../../../shared/components/pager/pager';
import { SelectField, SelectOption } from '../../../shared/components/select/select';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-localities-tab',
  host: { class: 'admin-page' },
  imports: [ReactiveFormsModule, FormsModule, Modal, Pager, SelectField],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="flex flex-wrap gap-3">
        <app-select
          class="w-64"
          ariaLabel="Filter by city"
          emptyLabel="All cities"
          [options]="cityOptions()"
          [ngModel]="cityFilter()"
          (ngModelChange)="cityFilter.set($event); reload()"
        />
        <input class="form-input w-56" placeholder="Search name or pincode" [ngModel]="search()" (ngModelChange)="search.set($event)" (keyup.enter)="reload()" (blur)="reload()" aria-label="Search localities" />
      </div>
      <button type="button" class="btn-primary" (click)="open('new')" [disabled]="!cities().length" [title]="cities().length ? '' : 'Add a city first'">Add locality</button>
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <div class="admin-table-card mt-4">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">Locality</th>
            <th class="px-4 py-3">City</th>
            <th class="px-4 py-3">Pincode</th>
            <th class="px-4 py-3 text-right">Properties</th>
            <th class="px-4 py-3">Flags</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (l of result()?.items ?? []; track l.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <p class="font-medium text-slate-900">{{ l.name }}</p>
                <p class="text-xs text-slate-500">{{ l.slug }}</p>
              </td>
              <td class="px-4 py-3">{{ l.cityName }}, {{ l.stateName }}</td>
              <td class="px-4 py-3">{{ l.pincode }}</td>
              <td class="px-4 py-3 text-right">{{ l.propertyCount }}</td>
              <td class="px-4 py-3 space-x-1 whitespace-nowrap">
                @if (l.isPopular) {
                  <span class="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Popular</span>
                }
                @if (!l.isActive) {
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">Inactive</span>
                }
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="open(l)">Edit</button>
                <button type="button" class="ml-4 font-medium text-red-600 hover:underline" (click)="remove(l)">Delete</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">{{ loading() ? 'Loading…' : 'No localities found.' }}</td></tr>
          }
        </tbody>
      </table>
      </div>
      @if (result(); as r) {
        <app-pager [page]="r.page" [pageSize]="r.pageSize" [totalCount]="r.totalCount" [totalPages]="r.totalPages" (pageChange)="load($event)" />
      }
    </div>

    @if (editing(); as current) {
      <app-modal [title]="current === 'new' ? 'Add locality' : 'Edit locality'" (closed)="editing.set(null)">
        <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4">
          @if (formError()) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError() }}</p>
          }
          <div>
            <label class="form-label" for="loc-city">City *</label>
            <app-select inputId="loc-city" formControlName="cityId" placeholder="Select a city" [options]="cityOptions()" />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="form-label" for="loc-name">Name *</label>
              <input id="loc-name" class="form-input" formControlName="name" />
            </div>
            <div>
              <label class="form-label" for="loc-pin">Pincode</label>
              <input id="loc-pin" class="form-input" formControlName="pincode" inputmode="numeric" maxlength="6" />
              @if (form.controls.pincode.invalid && form.controls.pincode.touched) {
                <p class="mt-1 text-xs text-red-600">Pincode must be 6 digits.</p>
              }
            </div>
          </div>
          <div>
            <label class="form-label" for="loc-slug">URL slug</label>
            <input id="loc-slug" class="form-input" formControlName="slug" placeholder="Generated from the name" />
          </div>
          <div class="flex gap-6">
            <label class="flex items-center gap-2 text-sm"><input type="checkbox" formControlName="isPopular" class="size-4 accent-brand-600" /> Popular (home page)</label>
            <label class="flex items-center gap-2 text-sm"><input type="checkbox" formControlName="isActive" class="size-4 accent-brand-600" /> Active</label>
          </div>
          <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" class="btn-outline" (click)="editing.set(null)">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
          </div>
        </form>
      </app-modal>
    }
  `,
})
export class LocalitiesTab {
  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly cities = signal<AdminCityOption[]>([]);
  protected readonly cityOptions = computed<SelectOption<number>[]>(() =>
    this.cities().map((c) => ({ value: c.id, label: c.name, hint: c.isActive ? c.stateName : `${c.stateName} · Inactive` })),
  );
  protected readonly result = signal<PagedResult<Locality> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly cityFilter = signal<number | null>(null);
  protected readonly search = signal('');
  private lastQuery = '';

  protected readonly editing = signal<Locality | 'new' | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    cityId: this.fb.control<number | null>(null, Validators.required),
    name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    slug: this.fb.nonNullable.control('', Validators.maxLength(120)),
    pincode: this.fb.nonNullable.control('', Validators.pattern(/^\d{6}$/)),
    isPopular: this.fb.nonNullable.control(false),
    isActive: this.fb.nonNullable.control(true),
  });

  constructor() {
    this.api.getCityOptions().subscribe({ next: (c) => this.cities.set(c) });
    this.load(1);
  }

  protected reload(): void {
    const query = `${this.cityFilter()}|${this.search().trim()}`;
    if (query === this.lastQuery) return;
    this.load(1);
  }

  protected load(page: number): void {
    this.lastQuery = `${this.cityFilter()}|${this.search().trim()}`;
    this.loading.set(true);
    this.api.getLocalities({ page, pageSize: PAGE_SIZE, cityId: this.cityFilter(), search: this.search().trim() }).subscribe({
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

  protected open(locality: Locality | 'new'): void {
    this.form.reset(
      locality === 'new'
        ? { cityId: this.cityFilter(), name: '', slug: '', pincode: '', isPopular: false, isActive: true }
        : {
            cityId: locality.cityId,
            name: locality.name,
            slug: locality.slug,
            pincode: locality.pincode ?? '',
            isPopular: locality.isPopular,
            isActive: locality.isActive,
          },
    );
    this.formError.set(null);
    this.editing.set(locality);
  }

  protected save(): void {
    const current = this.editing();
    if (!current || this.form.invalid) return;
    const v = this.form.getRawValue();
    const body = {
      cityId: v.cityId!,
      name: v.name.trim(),
      slug: v.slug.trim() || null,
      pincode: v.pincode.trim() || null,
      isPopular: v.isPopular,
      isActive: v.isActive,
    };

    this.saving.set(true);
    (current === 'new' ? this.api.createLocality(body) : this.api.updateLocality(current.id, body)).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(null);
        this.load(this.result()?.page ?? 1);
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(apiErrorMessage(err));
      },
    });
  }

  protected remove(locality: Locality): void {
    if (!confirm(`Delete the locality "${locality.name}"?`)) return;
    this.error.set(null);
    this.api.deleteLocality(locality.id).subscribe({
      next: () => this.load(this.result()?.page ?? 1),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
