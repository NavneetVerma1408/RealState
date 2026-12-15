import { Component, input, output } from '@angular/core';

/**
 * Simple dialog used by the admin forms. Render it with @if and close it from the parent:
 *   @if (editing()) { <app-modal title="Edit" (closed)="cancel()">…</app-modal> }
 */
@Component({
  selector: 'app-modal',
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:py-12" (click)="closed.emit()">
      <div
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title()"
        class="card w-full shadow-xl"
        [class]="wide() ? 'max-w-3xl' : 'max-w-lg'"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 class="text-lg font-semibold text-slate-900">{{ title() }}</h2>
          <button type="button" class="rounded-md p-1 text-slate-400 hover:text-slate-700" aria-label="Close" (click)="closed.emit()">
            <svg class="size-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M6 18 18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="p-6">
          <ng-content />
        </div>
      </div>
    </div>
  `,
})
export class Modal {
  readonly title = input.required<string>();
  readonly wide = input(false);
  readonly closed = output<void>();
}
