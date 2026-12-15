import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AdminPropertyListItem } from '../../../core/models/admin.models';
import { statusLabel } from '../../../core/models/property.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { MediaUrlPipe } from '../../../shared/pipes/media-url.pipe';
import { PricePipe } from '../../../shared/pipes/price.pipe';

/** Choose and order the properties shown in the home page "Featured properties" section. */
@Component({
  selector: 'app-featured',
  host: { class: 'flex flex-col xl:min-h-0 xl:flex-1' },
  imports: [FormsModule, RouterLink, MediaUrlPipe, PricePipe],
  template: `
    <h1 class="text-2xl font-semibold text-slate-900">Featured Properties</h1>
    <p class="text-sm text-slate-500">
      Shown on the home page in this order. How many are shown is set in
      <a routerLink="/admin/settings" class="font-medium text-brand-700 hover:underline">Website Settings</a> (Featured count).
    </p>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error() }}</p>
    }

    <div class="mt-6 grid gap-6 xl:min-h-0 xl:flex-1 xl:grid-cols-5">
      <!-- Current featured list -->
      <section class="card flex flex-col overflow-hidden xl:col-span-3 xl:min-h-0">
        <h2 class="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">Featured ({{ featured().length }})</h2>
        <ol class="divide-y divide-slate-100 overscroll-contain xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
          @for (p of featured(); track p.id; let i = $index; let first = $first; let last = $last) {
            <li class="flex items-center gap-3 px-4 py-3">
              <span class="w-6 text-center text-sm font-semibold text-slate-400">{{ i + 1 }}</span>
              @if (p.coverImageUrl) {
                <img [src]="p.coverImageUrl | mediaUrl" alt="" class="h-12 w-16 rounded object-cover" />
              } @else {
                <span class="h-12 w-16 rounded bg-slate-100"></span>
              }
              <div class="min-w-0 flex-1">
                <p class="truncate font-medium text-slate-900">{{ p.title }}</p>
                <p class="text-xs text-slate-500">{{ p.propertyCode }} · {{ p.localityName }}, {{ p.cityName }} · {{ p.price | price }}</p>
                @if (!p.isPublished || p.status === 'Sold') {
                  <p class="text-xs font-medium text-amber-700">Hidden on the website ({{ p.isPublished ? label(p.status) : 'not published' }})</p>
                }
              </div>
              <div class="flex shrink-0 items-center gap-1">
                <button type="button" class="rounded px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30" [disabled]="first || busy()" (click)="move(i, -1)" aria-label="Move up">↑</button>
                <button type="button" class="rounded px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30" [disabled]="last || busy()" (click)="move(i, 1)" aria-label="Move down">↓</button>
                <button type="button" class="ml-2 text-sm font-medium text-red-600 hover:underline" [disabled]="busy()" (click)="setFeatured(p, false)">Remove</button>
              </div>
            </li>
          } @empty {
            <li class="px-4 py-10 text-center text-slate-500">
              {{ loading() ? 'Loading…' : 'No featured properties yet. Add some from the list on the right.' }}
            </li>
          }
        </ol>
      </section>

      <!-- Add more -->
      <section class="card flex flex-col overflow-hidden xl:col-span-2 xl:min-h-0">
        <h2 class="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">Add properties</h2>
        <div class="p-4">
          <input class="form-input" placeholder="Search code or title, press Enter" [(ngModel)]="search" (keyup.enter)="loadCandidates()" aria-label="Search properties" />
        </div>
        <ul class="divide-y divide-slate-100 border-t border-slate-100 overscroll-contain xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
          @for (p of candidates(); track p.id) {
            <li class="flex items-center gap-3 px-4 py-3">
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-slate-900">{{ p.title }}</p>
                <p class="text-xs text-slate-500">{{ p.propertyCode }} · {{ p.cityName }} · {{ p.price | price }}</p>
              </div>
              <button type="button" class="btn-outline py-1.5" [disabled]="busy()" (click)="setFeatured(p, true)">Add</button>
            </li>
          } @empty {
            <li class="px-4 py-8 text-center text-sm text-slate-500">No published properties to add.</li>
          }
        </ul>
      </section>
    </div>
  `,
})
export class Featured {
  private readonly api = inject(AdminApi);

  protected readonly featured = signal<AdminPropertyListItem[]>([]);
  protected readonly candidates = signal<AdminPropertyListItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected search = '';

  constructor() {
    this.loadFeatured();
    this.loadCandidates();
  }

  protected label = statusLabel;

  protected move(index: number, direction: -1 | 1): void {
    const list = [...this.featured()];
    [list[index], list[index + direction]] = [list[index + direction], list[index]];
    this.featured.set(list); // optimistic
    this.busy.set(true);
    this.api.reorderFeatured(list.map((p) => p.id)).subscribe({
      next: () => this.busy.set(false),
      error: (err) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(err));
        this.loadFeatured();
      },
    });
  }

  protected setFeatured(p: AdminPropertyListItem, isFeatured: boolean): void {
    this.busy.set(true);
    this.error.set(null);
    this.api.setFeatured(p.id, isFeatured).subscribe({
      next: () => {
        this.busy.set(false);
        this.loadFeatured();
        this.loadCandidates();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  private loadFeatured(): void {
    this.api.getProperties({ isFeatured: true, sortBy: 'featuredOrder', pageSize: 100 }).subscribe({
      next: (r) => {
        this.featured.set(r.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected loadCandidates(): void {
    this.api
      .getProperties({ isFeatured: false, isPublished: true, search: this.search.trim(), pageSize: 20 })
      .subscribe({
        next: (r) => this.candidates.set(r.items.filter((p) => p.status !== 'Sold')),
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }
}
