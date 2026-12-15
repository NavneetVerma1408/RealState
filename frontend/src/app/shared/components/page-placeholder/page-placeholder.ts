import { Component, input } from '@angular/core';

/** Temporary scaffold block used by pages that are not implemented yet. */
@Component({
  selector: 'app-page-placeholder',
  template: `
    <div class="card p-6">
      <h1 class="text-2xl font-semibold text-slate-900">{{ title() }}</h1>
      @if (description()) {
        <p class="mt-1 text-slate-500">{{ description() }}</p>
      }
      @if (features().length) {
        <ul class="mt-4 grid gap-2 sm:grid-cols-2">
          @for (f of features(); track f) {
            <li class="flex items-center gap-2 text-sm text-slate-600">
              <span class="size-1.5 rounded-full bg-brand-500"></span>{{ f }}
            </li>
          }
        </ul>
      }
      <ng-content />
    </div>
  `,
})
export class PagePlaceholder {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly features = input<string[]>([]);
}
