import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, forkJoin } from 'rxjs';

import { Amenity, SaveAmenityRequest } from '../../../core/models/admin.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { AMENITY_ICONS, amenityIconByKey, guessAmenityIcon } from '../../../shared/amenity-icons';
import { AmenityIconComponent } from '../../../shared/components/amenity-icon/amenity-icon';
import { Modal } from '../../../shared/components/modal/modal';

type StatusFilter = 'all' | 'active' | 'inactive';

/**
 * Amenities: name, icon, order and active flag. Active amenities are offered in the property form
 * and shown (in this order) on property pages. Amenities in use cannot be deleted: deactivate them.
 */
@Component({
  selector: 'app-amenities',
  host: { class: 'admin-page' },
  imports: [FormsModule, ReactiveFormsModule, Modal, AmenityIconComponent],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900">Amenities</h1>
        <p class="text-sm text-slate-500">Features you can tick on a property. They appear on property pages in this order.</p>
      </div>
      <button type="button" class="btn-primary" (click)="openCreate()">Add amenity</button>
    </div>

    <div class="card mt-6 grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <input class="form-input" type="search" placeholder="Search amenities" aria-label="Search amenities" [ngModel]="search()" (ngModelChange)="search.set($event)" />
      <div class="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1" role="radiogroup" aria-label="Show">
        @for (f of statusFilters; track f.value) {
          <button
            type="button"
            role="radio"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition"
            [class]="status() === f.value ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
            [attr.aria-checked]="status() === f.value"
            (click)="status.set(f.value)"
          >
            {{ f.label }} <span class="text-xs text-slate-400">{{ counts()[f.value] }}</span>
          </button>
        }
      </div>
    </div>

    @if (error()) {
      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
        <span>{{ error() }}</span>
        @if (deactivateCandidate(); as a) {
          <button type="button" class="font-semibold underline" (click)="setActive(a, false)">Deactivate “{{ a.name }}” instead</button>
        }
      </div>
    }

    <div class="admin-table-card mt-4">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="w-24 px-4 py-3">Order</th>
            <th class="px-4 py-3">Amenity</th>
            <th class="px-4 py-3">Used by</th>
            <th class="px-4 py-3">Active</th>
            <th class="px-4 py-3"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (a of visible(); track a.id) {
            <tr class="hover:bg-slate-50" [class.opacity-60]="!a.isActive">
              <td class="px-4 py-2">
                <div class="flex items-center gap-1">
                  <button type="button" class="order-btn" [disabled]="!canReorder() || isFirst(a) || busy()" [attr.aria-label]="'Move ' + a.name + ' up'" (click)="move(a, -1)">
                    <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" /></svg>
                  </button>
                  <button type="button" class="order-btn" [disabled]="!canReorder() || isLast(a) || busy()" [attr.aria-label]="'Move ' + a.name + ' down'" (click)="move(a, 1)">
                    <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>
                  </button>
                </div>
              </td>
              <td class="px-4 py-2">
                <div class="flex items-center gap-3">
                  <span class="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                    <app-amenity-icon class="size-[18px]" [icon]="a.icon" [name]="a.name" />
                  </span>
                  <span>
                    <span class="font-medium text-slate-900">{{ a.name }}</span>
                    @if (!a.icon) {
                      <span class="block text-xs text-slate-400">Icon chosen automatically</span>
                    }
                  </span>
                </div>
              </td>
              <td class="px-4 py-2 text-slate-600">{{ a.propertyCount === 0 ? '—' : a.propertyCount === 1 ? '1 property' : a.propertyCount + ' properties' }}</td>
              <td class="px-4 py-2">
                <button
                  type="button"
                  role="switch"
                  class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50"
                  [class]="a.isActive ? 'bg-brand-600' : 'bg-slate-300'"
                  [attr.aria-checked]="a.isActive"
                  [attr.aria-label]="(a.isActive ? 'Deactivate ' : 'Activate ') + a.name"
                  [disabled]="busy()"
                  (click)="setActive(a, !a.isActive)"
                >
                  <span class="inline-block size-5 rounded-full bg-white shadow transition" [class]="a.isActive ? 'translate-x-5.5' : 'translate-x-0.5'"></span>
                </button>
              </td>
              <td class="px-4 py-2 text-right whitespace-nowrap">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="openEdit(a)">Edit</button>
                <button type="button" class="ml-4 font-medium text-red-600 hover:underline disabled:opacity-50" [disabled]="busy()" (click)="remove(a)">Delete</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="px-4 py-12 text-center text-slate-500">
                {{ loading() ? 'Loading…' : search() || status() !== 'all' ? 'No amenities match.' : 'No amenities yet.' }}
              </td>
            </tr>
          }
        </tbody>
      </table>
      </div>
      @if (!canReorder() && amenities().length) {
        <p class="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">Clear the search and show “All” to reorder.</p>
      }
    </div>

    @if (editing()) {
      <app-modal [title]="editing() === 'new' ? 'Add amenity' : 'Edit amenity'" [wide]="true" (closed)="close()">
        <form class="space-y-5" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <div>
              <label class="form-label" for="am-name">Name *</label>
              <input id="am-name" class="form-input" formControlName="name" placeholder="e.g. Swimming Pool" [class.border-red-400]="form.controls.name.invalid && form.controls.name.touched" />
            </div>
            <div>
              <label class="form-label" for="am-order">Order</label>
              <input id="am-order" class="form-input" type="number" min="0" formControlName="displayOrder" />
            </div>
          </div>

          <div>
            <div class="flex items-baseline justify-between gap-3">
              <span class="form-label">Icon</span>
              <span class="text-xs text-slate-500">{{ selectedIconLabel() }}</span>
            </div>
            <div class="grid grid-cols-6 gap-2 sm:grid-cols-10" role="radiogroup" aria-label="Icon">
              <button
                type="button"
                role="radio"
                class="icon-option"
                [class.is-selected]="!form.controls.icon.value"
                [attr.aria-checked]="!form.controls.icon.value"
                title="Automatic: chosen from the name"
                (click)="pickIcon(null)"
              >
                <span class="text-[10px] leading-tight font-semibold">AUTO</span>
              </button>
              @for (i of icons; track i.key) {
                <button
                  type="button"
                  role="radio"
                  class="icon-option"
                  [class.is-selected]="form.controls.icon.value === i.key"
                  [attr.aria-checked]="form.controls.icon.value === i.key"
                  [attr.aria-label]="i.label"
                  [title]="i.label"
                  (click)="pickIcon(i.key)"
                >
                  <app-amenity-icon class="size-5" [icon]="i.key" />
                </button>
              }
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
            <div>
              <p class="text-xs font-medium text-slate-500">Preview on the property page</p>
              <span class="mt-2 inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700">
                <span class="grid size-7 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <app-amenity-icon class="size-4" [icon]="form.controls.icon.value" [name]="previewName()" />
                </span>
                {{ previewName() || 'Amenity name' }}
              </span>
            </div>
            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" class="size-4 accent-brand-600" formControlName="isActive" />
              Active (can be ticked on properties)
            </label>
          </div>

          @if (formError()) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{{ formError() }}</p>
          }
          <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" class="btn-outline" (click)="close()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
          </div>
        </form>
      </app-modal>
    }
  `,
  styles: `
    .order-btn {
      display: grid;
      width: 1.75rem;
      height: 1.75rem;
      place-items: center;
      border-radius: 0.375rem;
      color: #64748b;
      transition: all 150ms;
    }
    .order-btn:hover:not(:disabled) {
      background: #eef6f4;
      color: #1d5347;
    }
    .order-btn:disabled {
      opacity: 0.3;
    }
    .icon-option {
      display: grid;
      aspect-ratio: 1;
      place-items: center;
      border-radius: 0.75rem;
      border: 1px solid #e2e8f0;
      background: white;
      color: #475569;
      transition: all 150ms;
    }
    .icon-option:hover {
      border-color: #78bba9;
      color: #1d5347;
    }
    .icon-option.is-selected {
      border-color: #236757;
      background: #eef6f4;
      color: #1d5347;
      box-shadow: 0 0 0 2px rgb(35 103 87 / 0.25);
    }
  `,
})
export class Amenities {
  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly icons = AMENITY_ICONS;
  protected readonly statusFilters: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
  ];

  protected readonly amenities = signal<Amenity[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Offered after a failed delete: in-use amenities can be deactivated instead. */
  protected readonly deactivateCandidate = signal<Amenity | null>(null);

  protected readonly search = signal('');
  protected readonly status = signal<StatusFilter>('all');

  protected readonly editing = signal<Amenity | 'new' | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    icon: this.fb.control<string | null>(null),
    displayOrder: [0, [Validators.required, Validators.min(0)]],
    isActive: [true],
  });

  protected readonly previewName = toSignal(this.form.controls.name.valueChanges, { initialValue: '' });
  private readonly iconValue = toSignal(this.form.controls.icon.valueChanges, { initialValue: null as string | null });

  protected readonly selectedIconLabel = computed(() => {
    const key = this.iconValue();
    if (key) return amenityIconByKey(key)?.label ?? key;
    const guess = amenityIconByKey(guessAmenityIcon(this.previewName() ?? ''));
    return `Automatic${guess && guess.key !== 'check' ? ` (${guess.label.toLowerCase()})` : ''}`;
  });

  protected readonly counts = computed(() => {
    const all = this.amenities();
    const active = all.filter((a) => a.isActive).length;
    return { all: all.length, active, inactive: all.length - active };
  });

  protected readonly visible = computed(() => {
    const q = this.search().trim().toLowerCase();
    const status = this.status();
    return this.amenities().filter(
      (a) => (status === 'all' || a.isActive === (status === 'active')) && (!q || a.name.toLowerCase().includes(q)),
    );
  });

  /** Reordering works on the full, unfiltered list. */
  protected readonly canReorder = computed(() => !this.search().trim() && this.status() === 'all');

  constructor() {
    this.load();
  }

  private load(): void {
    this.api.getAmenities().subscribe({
      next: (list) => {
        this.amenities.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected isFirst(a: Amenity): boolean {
    return this.amenities()[0]?.id === a.id;
  }

  protected isLast(a: Amenity): boolean {
    const list = this.amenities();
    return list[list.length - 1]?.id === a.id;
  }

  // ---- Dialog ----------------------------------------------------------------

  protected openCreate(): void {
    const nextOrder = Math.max(0, ...this.amenities().map((a) => a.displayOrder)) + 1;
    this.form.reset({ name: '', icon: null, displayOrder: nextOrder, isActive: true });
    this.formError.set(null);
    this.editing.set('new');
  }

  protected openEdit(a: Amenity): void {
    this.form.reset({ name: a.name, icon: a.icon, displayOrder: a.displayOrder, isActive: a.isActive });
    this.formError.set(null);
    this.editing.set(a);
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected pickIcon(key: string | null): void {
    this.form.controls.icon.setValue(key);
    this.form.markAsDirty();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Enter a name.');
      return;
    }
    const v = this.form.getRawValue();
    const body: SaveAmenityRequest = { name: v.name.trim(), icon: v.icon, displayOrder: Number(v.displayOrder) || 0, isActive: v.isActive };
    const current = this.editing();
    const request = current === 'new' || !current ? this.api.createAmenity(body) : this.api.updateAmenity(current.id, body);

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(null);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(apiErrorMessage(err));
      },
    });
  }

  // ---- Row actions -------------------------------------------------------------

  protected setActive(a: Amenity, isActive: boolean): void {
    this.run(this.api.updateAmenity(a.id, this.toRequest(a, { isActive })));
  }

  /** Swaps with the neighbour; orders are renumbered 1..n so equal orders cannot block a move. */
  protected move(a: Amenity, step: -1 | 1): void {
    const list = [...this.amenities()];
    const index = list.findIndex((x) => x.id === a.id);
    const target = index + step;
    if (index < 0 || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];

    const changed = list
      .map((x, i) => ({ amenity: x, order: i + 1 }))
      .filter(({ amenity, order }) => amenity.displayOrder !== order);
    if (!changed.length) return;

    // Optimistic: show the new order straight away.
    this.amenities.set(list.map((x, i) => ({ ...x, displayOrder: i + 1 })));
    this.run(forkJoin(changed.map(({ amenity, order }) => this.api.updateAmenity(amenity.id, this.toRequest(amenity, { displayOrder: order })))));
  }

  protected remove(a: Amenity): void {
    this.deactivateCandidate.set(null);
    if (a.propertyCount > 0) {
      this.error.set(`“${a.name}” is used by ${a.propertyCount === 1 ? '1 property' : a.propertyCount + ' properties'}, so it cannot be deleted.`);
      if (a.isActive) this.deactivateCandidate.set(a);
      return;
    }
    if (!confirm(`Delete the amenity “${a.name}”?`)) return;
    this.run(this.api.deleteAmenity(a.id));
  }

  private toRequest(a: Amenity, changes: Partial<SaveAmenityRequest>): SaveAmenityRequest {
    return { name: a.name, icon: a.icon, displayOrder: a.displayOrder, isActive: a.isActive, ...changes };
  }

  private run(request: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set(null);
    this.deactivateCandidate.set(null);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.load();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(err));
        this.load();
      },
    });
  }
}
