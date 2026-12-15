import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Category, SaveCategoryRequest } from '../../../core/models/admin.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { ImageUpload } from '../../../shared/components/image-upload/image-upload';
import { Modal } from '../../../shared/components/modal/modal';
import { SelectField, SelectOption } from '../../../shared/components/select/select';
import { MediaUrlPipe } from '../../../shared/pipes/media-url.pipe';

/** Categories: parent / sub-category tree, image, order, active and "show on home" flags. */
@Component({
  selector: 'app-categories',
  host: { class: 'admin-page' },
  imports: [ReactiveFormsModule, Modal, ImageUpload, MediaUrlPipe, SelectField],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900">Categories</h1>
        <p class="text-sm text-slate-500">Property types. Categories marked "Home" appear in the home page "Browse by category" section.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openCreate()">Add category</button>
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <div class="admin-table-card mt-6">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">Category</th>
            <th class="px-4 py-3">Slug</th>
            <th class="px-4 py-3 text-right">Properties</th>
            <th class="px-4 py-3 text-right">Order</th>
            <th class="px-4 py-3">Home</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @if (loading()) {
            <tr><td colspan="7" class="px-4 py-8 text-center text-slate-500">Loading…</td></tr>
          }
          @for (c of categories(); track c.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3" [class.pl-8]="c.parentId">
                  @if (c.imageUrl) {
                    <img [src]="c.imageUrl | mediaUrl" alt="" class="size-9 rounded object-cover" />
                  } @else {
                    <span class="size-9 rounded bg-slate-100"></span>
                  }
                  <div>
                    <p class="font-medium text-slate-900">{{ c.name }}</p>
                    @if (c.parentName) {
                      <p class="text-xs text-slate-500">in {{ c.parentName }}</p>
                    }
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-slate-500">{{ c.slug }}</td>
              <td class="px-4 py-3 text-right">{{ c.propertyCount }}</td>
              <td class="px-4 py-3 text-right">{{ c.displayOrder }}</td>
              <td class="px-4 py-3">
                @if (c.showOnHome) {
                  <span class="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Home</span>
                }
              </td>
              <td class="px-4 py-3">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" [class]="c.isActive ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'">
                  {{ c.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="openEdit(c)">Edit</button>
                <button type="button" class="ml-4 font-medium text-red-600 hover:underline" (click)="remove(c)">Delete</button>
              </td>
            </tr>
          } @empty {
            @if (!loading()) {
              <tr><td colspan="7" class="px-4 py-8 text-center text-slate-500">No categories yet.</td></tr>
            }
          }
        </tbody>
      </table>
      </div>
    </div>

    @if (editing(); as current) {
      <app-modal [title]="current === 'new' ? 'Add category' : 'Edit category'" (closed)="close()">
        <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4">
          @if (formError()) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError() }}</p>
          }
          <div>
            <label class="form-label" for="cat-name">Name *</label>
            <input id="cat-name" class="form-input" formControlName="name" />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="form-label" for="cat-slug">URL slug</label>
              <input id="cat-slug" class="form-input" formControlName="slug" placeholder="Generated from the name" />
            </div>
            <div>
              <label class="form-label" for="cat-parent">Parent category</label>
              <app-select inputId="cat-parent" formControlName="parentId" emptyLabel="None (top level)" [options]="parentOptions()" />
            </div>
          </div>
          <div>
            <label class="form-label" for="cat-desc">Description</label>
            <textarea id="cat-desc" rows="2" class="form-input" formControlName="description"></textarea>
          </div>
          <div>
            <span class="form-label">Image</span>
            <app-image-upload formControlName="imageUrl" folder="categories" />
          </div>
          <div class="grid gap-4 sm:grid-cols-3">
            <div>
              <label class="form-label" for="cat-order">Display order</label>
              <input id="cat-order" type="number" min="0" class="form-input" formControlName="displayOrder" />
            </div>
            <label class="flex items-center gap-2 pt-6 text-sm">
              <input type="checkbox" formControlName="isActive" class="size-4 accent-brand-600" /> Active
            </label>
            <label class="flex items-center gap-2 pt-6 text-sm">
              <input type="checkbox" formControlName="showOnHome" class="size-4 accent-brand-600" /> Show on home page
            </label>
          </div>
          <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" class="btn-outline" (click)="close()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
          </div>
        </form>
      </app-modal>
    }
  `,
})
export class Categories {
  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly editing = signal<Category | 'new' | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    slug: this.fb.nonNullable.control('', Validators.maxLength(120)),
    parentId: this.fb.control<number | null>(null),
    description: this.fb.nonNullable.control('', Validators.maxLength(500)),
    imageUrl: this.fb.control<string | null>(null),
    displayOrder: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)]),
    isActive: this.fb.nonNullable.control(true),
    showOnHome: this.fb.nonNullable.control(true),
  });

  /** Only top-level categories can be parents (one level of nesting), and never the edited one. */
  protected readonly parentOptions = computed(() => {
    const current = this.editing();
    const currentId = current && current !== 'new' ? current.id : null;
    return this.categories()
      .filter((c) => c.parentId === null && c.id !== currentId)
      .map<SelectOption<number>>((c) => ({ value: c.id, label: c.name, hint: c.isActive ? undefined : 'Inactive' }));
  });

  constructor() {
    this.load();
  }

  protected openCreate(): void {
    this.form.reset({ name: '', slug: '', parentId: null, description: '', imageUrl: null, displayOrder: 0, isActive: true, showOnHome: true });
    this.formError.set(null);
    this.editing.set('new');
  }

  protected openEdit(c: Category): void {
    this.form.reset({
      name: c.name,
      slug: c.slug,
      parentId: c.parentId,
      description: c.description ?? '',
      imageUrl: c.imageUrl,
      displayOrder: c.displayOrder,
      isActive: c.isActive,
      showOnHome: c.showOnHome,
    });
    this.formError.set(null);
    this.editing.set(c);
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected save(): void {
    const current = this.editing();
    if (!current || this.form.invalid) return;

    const v = this.form.getRawValue();
    const body: SaveCategoryRequest = {
      name: v.name.trim(),
      slug: v.slug.trim() || null,
      parentId: v.parentId,
      description: v.description.trim() || null,
      imageUrl: v.imageUrl,
      displayOrder: v.displayOrder ?? 0,
      isActive: v.isActive,
      showOnHome: v.showOnHome,
    };

    this.saving.set(true);
    const request = current === 'new' ? this.api.createCategory(body) : this.api.updateCategory(current.id, body);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.close();
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(apiErrorMessage(err));
      },
    });
  }

  protected remove(c: Category): void {
    if (!confirm(`Delete the category "${c.name}"?`)) return;
    this.error.set(null);
    this.api.deleteCategory(c.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.getCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
