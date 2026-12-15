import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';

import { City, State } from '../../../core/models/admin.models';
import { PagedResult } from '../../../core/models/api.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { ImageUpload } from '../../../shared/components/image-upload/image-upload';
import { Modal } from '../../../shared/components/modal/modal';
import { Pager } from '../../../shared/components/pager/pager';
import { SelectField, SelectOption } from '../../../shared/components/select/select';
import { MediaUrlPipe } from '../../../shared/pipes/media-url.pipe';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-cities-tab',
  host: { class: 'admin-page' },
  imports: [ReactiveFormsModule, FormsModule, Modal, ImageUpload, Pager, MediaUrlPipe, SelectField],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="flex flex-wrap gap-3">
        <app-select
          class="w-52"
          ariaLabel="Filter by state"
          emptyLabel="All states"
          [options]="stateOptions()"
          [ngModel]="stateFilter()"
          (ngModelChange)="stateFilter.set($event); reload()"
        />
        <input class="form-input w-56" placeholder="Search cities" [ngModel]="search()" (ngModelChange)="search.set($event)" (keyup.enter)="reload()" (blur)="reload()" aria-label="Search cities" />
      </div>
      <button type="button" class="btn-primary" (click)="open('new')" [disabled]="!states().length" [title]="states().length ? '' : 'Add a state first'">Add city</button>
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <div class="admin-table-card mt-4">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">City</th>
            <th class="px-4 py-3">State</th>
            <th class="px-4 py-3 text-right">Localities</th>
            <th class="px-4 py-3 text-right">Properties</th>
            <th class="px-4 py-3">Flags</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (c of result()?.items ?? []; track c.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  @if (c.imageUrl) {
                    <img [src]="c.imageUrl | mediaUrl" alt="" class="size-9 rounded object-cover" />
                  } @else {
                    <span class="size-9 rounded bg-slate-100"></span>
                  }
                  <div>
                    <p class="font-medium text-slate-900">{{ c.name }}</p>
                    <p class="text-xs text-slate-500">{{ c.slug }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">{{ c.stateName }}</td>
              <td class="px-4 py-3 text-right">{{ c.localityCount }}</td>
              <td class="px-4 py-3 text-right">{{ c.propertyCount }}</td>
              <td class="px-4 py-3 space-x-1 whitespace-nowrap">
                @if (c.isPopular) {
                  <span class="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Popular</span>
                }
                @if (!c.isActive) {
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">Inactive</span>
                }
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="open(c)">Edit</button>
                <button type="button" class="ml-4 font-medium text-red-600 hover:underline" (click)="remove(c)">Delete</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">{{ loading() ? 'Loading…' : 'No cities found.' }}</td></tr>
          }
        </tbody>
      </table>
      </div>
      @if (result(); as r) {
        <app-pager [page]="r.page" [pageSize]="r.pageSize" [totalCount]="r.totalCount" [totalPages]="r.totalPages" (pageChange)="load($event)" />
      }
    </div>

    @if (editing(); as current) {
      <app-modal [title]="current === 'new' ? 'Add city' : 'Edit city'" (closed)="editing.set(null)">
        <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4">
          @if (formError()) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError() }}</p>
          }
          <div>
            <label class="form-label" for="city-state">State *</label>
            <app-select inputId="city-state" formControlName="stateId" placeholder="Select a state" [options]="stateOptions()" />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="form-label" for="city-name">Name *</label>
              <input id="city-name" class="form-input" formControlName="name" />
            </div>
            <div>
              <label class="form-label" for="city-slug">URL slug</label>
              <input id="city-slug" class="form-input" formControlName="slug" placeholder="Generated from the name" />
            </div>
          </div>
          <div>
            <span class="form-label">Image (shown on the home page tile)</span>
            <app-image-upload formControlName="imageUrl" folder="cities" />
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
export class CitiesTab {
  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly states = signal<State[]>([]);
  protected readonly stateOptions = computed<SelectOption<number>[]>(() =>
    this.states().map((s) => ({ value: s.id, label: s.name, hint: s.isActive ? undefined : 'Inactive' })),
  );
  protected readonly result = signal<PagedResult<City> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly stateFilter = signal<number | null>(null);
  protected readonly search = signal('');
  private lastQuery = '';

  protected readonly editing = signal<City | 'new' | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    stateId: this.fb.control<number | null>(null, Validators.required),
    name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    slug: this.fb.nonNullable.control('', Validators.maxLength(120)),
    imageUrl: this.fb.control<string | null>(null),
    isPopular: this.fb.nonNullable.control(false),
    isActive: this.fb.nonNullable.control(true),
  });

  constructor() {
    this.api.getStates().subscribe({ next: (s) => this.states.set(s) });
    this.load(1);
  }

  /** Re-runs the search from page 1 when the filters changed. */
  protected reload(): void {
    const query = `${this.stateFilter()}|${this.search().trim()}`;
    if (query === this.lastQuery) return;
    this.load(1);
  }

  protected load(page: number): void {
    this.lastQuery = `${this.stateFilter()}|${this.search().trim()}`;
    this.loading.set(true);
    this.api.getCities({ page, pageSize: PAGE_SIZE, stateId: this.stateFilter(), search: this.search().trim() }).subscribe({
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

  protected open(city: City | 'new'): void {
    this.form.reset(
      city === 'new'
        ? { stateId: this.stateFilter(), name: '', slug: '', imageUrl: null, isPopular: false, isActive: true }
        : { stateId: city.stateId, name: city.name, slug: city.slug, imageUrl: city.imageUrl, isPopular: city.isPopular, isActive: city.isActive },
    );
    this.formError.set(null);
    this.editing.set(city);
  }

  protected save(): void {
    const current = this.editing();
    if (!current || this.form.invalid) return;
    const v = this.form.getRawValue();
    const body = {
      stateId: v.stateId!,
      name: v.name.trim(),
      slug: v.slug.trim() || null,
      imageUrl: v.imageUrl,
      isPopular: v.isPopular,
      isActive: v.isActive,
    };

    this.saving.set(true);
    (current === 'new' ? this.api.createCity(body) : this.api.updateCity(current.id, body)).subscribe({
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

  protected remove(city: City): void {
    if (!confirm(`Delete the city "${city.name}"?`)) return;
    this.error.set(null);
    this.api.deleteCity(city.id).subscribe({
      next: () => this.load(this.result()?.page ?? 1),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
