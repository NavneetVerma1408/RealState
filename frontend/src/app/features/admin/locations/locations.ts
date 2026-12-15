import { Component, signal } from '@angular/core';

import { CitiesTab } from './cities-tab';
import { LocalitiesTab } from './localities-tab';
import { StatesTab } from './states-tab';

type Tab = 'cities' | 'localities' | 'states';

/** States, cities and localities. Popular cities / localities appear on the home page. */
@Component({
  selector: 'app-locations',
  host: { class: 'admin-page' },
  imports: [StatesTab, CitiesTab, LocalitiesTab],
  template: `
    <h1 class="text-2xl font-semibold text-slate-900">Locations</h1>
    <p class="text-sm text-slate-500">
      Cities and localities marked "Popular" are shown in the home page "Popular locations" section.
    </p>

    <div class="mt-6 flex gap-1 border-b border-slate-200" role="tablist">
      @for (t of tabs; track t.id) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="tab() === t.id"
          class="-mb-px border-b-2 px-4 py-2 text-sm font-medium"
          [class]="tab() === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'"
          (click)="tab.set(t.id)"
        >
          {{ t.label }}
        </button>
      }
    </div>

    <div class="admin-page mt-6">
      @switch (tab()) {
        @case ('states') { <app-states-tab /> }
        @case ('cities') { <app-cities-tab /> }
        @case ('localities') { <app-localities-tab /> }
      }
    </div>
  `,
})
export class Locations {
  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'cities', label: 'Cities' },
    { id: 'localities', label: 'Localities' },
    { id: 'states', label: 'States' },
  ];
  protected readonly tab = signal<Tab>('cities');
}
