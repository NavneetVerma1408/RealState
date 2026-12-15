import { Component } from '@angular/core';

import { RevealDirective } from '../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-dashboard',
  imports: [RevealDirective],
  template: `
    <h1 class="text-2xl font-semibold text-slate-900">Dashboard</h1>
    <div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      @for (stat of stats; track stat.label; let i = $index) {
        <div appReveal [revealDelay]="i * 0.05" class="card p-5">
          <p class="text-sm text-slate-500">{{ stat.label }}</p>
          <p class="mt-2 text-3xl font-semibold text-slate-900">{{ stat.value }}</p>
        </div>
      }
    </div>
  `,
})
export class Dashboard {
  // TODO: load from GET /api/admin/dashboard
  protected readonly stats = [
    { label: 'Total properties', value: '—' },
    { label: 'Available', value: '—' },
    { label: 'Sold', value: '—' },
    { label: 'Enquiries', value: '—' },
    { label: 'Site visits', value: '—' },
  ];
}
