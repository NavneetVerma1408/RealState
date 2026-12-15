import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { BudgetRange, SaveBudgetRangeRequest } from '../../../core/models/admin.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { formatPrice } from '../../../core/utils/share.utils';
import { Modal } from '../../../shared/components/modal/modal';
import { PricePipe } from '../../../shared/pipes/price.pipe';

/** Budget options of the home page search ("Under ₹50 L", "₹1 Cr – ₹2 Cr", ...). */
@Component({
  selector: 'app-budget-ranges',
  host: { class: 'admin-page' },
  imports: [ReactiveFormsModule, Modal, PricePipe],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900">Budget Ranges</h1>
        <p class="text-sm text-slate-500">Budget options in the home page search. Leave a bound empty for "under" / "above" ranges.</p>
      </div>
      <button type="button" class="btn-primary" (click)="open('new')">Add budget range</button>
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }

    <div class="admin-table-card mt-6">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">Label</th>
            <th class="px-4 py-3">Minimum</th>
            <th class="px-4 py-3">Maximum</th>
            <th class="px-4 py-3 text-right">Order</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (b of ranges(); track b.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3 font-medium text-slate-900">{{ b.label }}</td>
              <td class="px-4 py-3">{{ b.minPrice === null ? '—' : (b.minPrice | price) }}</td>
              <td class="px-4 py-3">{{ b.maxPrice === null ? '—' : (b.maxPrice | price) }}</td>
              <td class="px-4 py-3 text-right">{{ b.displayOrder }}</td>
              <td class="px-4 py-3">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" [class]="b.isActive ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'">{{
                  b.isActive ? 'Active' : 'Inactive'
                }}</span>
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="open(b)">Edit</button>
                <button type="button" class="ml-4 font-medium text-red-600 hover:underline" (click)="remove(b)">Delete</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">{{ loading() ? 'Loading…' : 'No budget ranges yet.' }}</td></tr>
          }
        </tbody>
      </table>
      </div>
    </div>

    @if (editing(); as current) {
      <app-modal [title]="current === 'new' ? 'Add budget range' : 'Edit budget range'" (closed)="editing.set(null)">
        <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4">
          @if (formError()) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError() }}</p>
          }
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="form-label" for="br-min">Minimum price (₹)</label>
              <input id="br-min" type="number" min="0" step="1" class="form-input" formControlName="minPrice" placeholder="No minimum" />
              @if (formValue()?.minPrice; as min) {
                <p class="mt-1 text-xs text-slate-500">{{ min | price }}</p>
              }
            </div>
            <div>
              <label class="form-label" for="br-max">Maximum price (₹)</label>
              <input id="br-max" type="number" min="0" step="1" class="form-input" formControlName="maxPrice" placeholder="No maximum" />
              @if (formValue()?.maxPrice; as max) {
                <p class="mt-1 text-xs text-slate-500">{{ max | price }}</p>
              }
            </div>
          </div>
          <div>
            <label class="form-label" for="br-label">Label *</label>
            <div class="flex gap-2">
              <input id="br-label" class="form-input" formControlName="label" placeholder="e.g. ₹50 L – ₹1 Cr" />
              <button type="button" class="btn-outline shrink-0" (click)="suggestLabel()">Suggest</button>
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="form-label" for="br-order">Display order</label>
              <input id="br-order" type="number" min="0" class="form-input" formControlName="displayOrder" />
            </div>
            <label class="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" formControlName="isActive" class="size-4 accent-brand-600" /> Active</label>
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
export class BudgetRanges {
  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly ranges = signal<BudgetRange[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal<BudgetRange | 'new' | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    label: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    minPrice: this.fb.control<number | null>(null, Validators.min(0)),
    maxPrice: this.fb.control<number | null>(null, Validators.min(0)),
    displayOrder: this.fb.nonNullable.control(0, Validators.min(0)),
    isActive: this.fb.nonNullable.control(true),
  });
  protected readonly formValue = toSignal(this.form.valueChanges);

  constructor() {
    this.load();
  }

  protected open(range: BudgetRange | 'new'): void {
    const nextOrder = Math.max(0, ...this.ranges().map((r) => r.displayOrder)) + 1;
    this.form.reset(
      range === 'new'
        ? { label: '', minPrice: null, maxPrice: null, displayOrder: nextOrder, isActive: true }
        : { label: range.label, minPrice: range.minPrice, maxPrice: range.maxPrice, displayOrder: range.displayOrder, isActive: range.isActive },
    );
    this.formError.set(null);
    this.editing.set(range);
  }

  /** "Under ₹50 L", "₹50 L – ₹1 Cr", "Above ₹5 Cr" from the bounds. */
  protected suggestLabel(): void {
    const { minPrice: min, maxPrice: max } = this.form.getRawValue();
    let label = '';
    if (min && max) label = `${formatPrice(min)} – ${formatPrice(max)}`;
    else if (max) label = `Under ${formatPrice(max)}`;
    else if (min) label = `Above ${formatPrice(min)}`;
    if (label) this.form.controls.label.setValue(label);
  }

  protected save(): void {
    const current = this.editing();
    if (!current || this.form.invalid) return;
    const v = this.form.getRawValue();
    const body: SaveBudgetRangeRequest = {
      label: v.label.trim(),
      minPrice: v.minPrice ?? null,
      maxPrice: v.maxPrice ?? null,
      displayOrder: v.displayOrder ?? 0,
      isActive: v.isActive,
    };

    this.saving.set(true);
    (current === 'new' ? this.api.createBudgetRange(body) : this.api.updateBudgetRange(current.id, body)).subscribe({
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

  protected remove(range: BudgetRange): void {
    if (!confirm(`Delete the budget range "${range.label}"?`)) return;
    this.error.set(null);
    this.api.deleteBudgetRange(range.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.getBudgetRanges().subscribe({
      next: (ranges) => {
        this.ranges.set(ranges);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
