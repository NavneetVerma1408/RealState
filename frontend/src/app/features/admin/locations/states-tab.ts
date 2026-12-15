import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { State } from '../../../core/models/admin.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { Modal } from '../../../shared/components/modal/modal';

@Component({
  selector: 'app-states-tab',
  host: { class: 'admin-page' },
  imports: [ReactiveFormsModule, Modal],
  template: `
    <div class="flex justify-end">
      <button type="button" class="btn-primary" (click)="open('new')">Add state</button>
    </div>
    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ error() }}</p>
    }
    <div class="admin-table-card mt-4">
      <div class="admin-table-scroll">
      <table class="w-full text-left text-sm">
        <thead class="admin-thead">
          <tr>
            <th class="px-4 py-3">State</th>
            <th class="px-4 py-3">Slug</th>
            <th class="px-4 py-3 text-right">Cities</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (s of states(); track s.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-4 py-3 font-medium text-slate-900">{{ s.name }}</td>
              <td class="px-4 py-3 text-slate-500">{{ s.slug }}</td>
              <td class="px-4 py-3 text-right">{{ s.cityCount }}</td>
              <td class="px-4 py-3">
                <span class="rounded-full px-2 py-0.5 text-xs font-medium" [class]="s.isActive ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'">{{
                  s.isActive ? 'Active' : 'Inactive'
                }}</span>
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button type="button" class="font-medium text-brand-700 hover:underline" (click)="open(s)">Edit</button>
                <button type="button" class="ml-4 font-medium text-red-600 hover:underline" (click)="remove(s)">Delete</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="px-4 py-8 text-center text-slate-500">
                {{ loading() ? 'Loading…' : 'No states yet. Add one to start adding cities.' }}
              </td>
            </tr>
          }
        </tbody>
      </table>
      </div>
    </div>

    @if (editing(); as current) {
      <app-modal [title]="current === 'new' ? 'Add state' : 'Edit state'" (closed)="editing.set(null)">
        <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4">
          @if (formError()) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ formError() }}</p>
          }
          <div>
            <label class="form-label" for="st-name">Name *</label>
            <input id="st-name" class="form-input" formControlName="name" />
          </div>
          <div>
            <label class="form-label" for="st-slug">URL slug</label>
            <input id="st-slug" class="form-input" formControlName="slug" placeholder="Generated from the name" />
          </div>
          <label class="flex items-center gap-2 text-sm">
            <input type="checkbox" formControlName="isActive" class="size-4 accent-brand-600" /> Active
          </label>
          <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" class="btn-outline" (click)="editing.set(null)">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
          </div>
        </form>
      </app-modal>
    }
  `,
})
export class StatesTab {
  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly states = signal<State[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal<State | 'new' | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    slug: ['', Validators.maxLength(120)],
    isActive: [true],
  });

  constructor() {
    this.load();
  }

  protected open(state: State | 'new'): void {
    this.form.reset(
      state === 'new'
        ? { name: '', slug: '', isActive: true }
        : { name: state.name, slug: state.slug, isActive: state.isActive },
    );
    this.formError.set(null);
    this.editing.set(state);
  }

  protected save(): void {
    const current = this.editing();
    if (!current || this.form.invalid) return;
    const v = this.form.getRawValue();
    const body = { name: v.name.trim(), slug: v.slug.trim() || null, isActive: v.isActive };

    this.saving.set(true);
    (current === 'new' ? this.api.createState(body) : this.api.updateState(current.id, body)).subscribe({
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

  protected remove(state: State): void {
    if (!confirm(`Delete the state "${state.name}"?`)) return;
    this.error.set(null);
    this.api.deleteState(state.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.getStates().subscribe({
      next: (states) => {
        this.states.set(states);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
