import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Numbered pagination for public listings: real links (?page=N), so crawlers can follow them.
 * Page 1 drops the parameter. Other query parameters are kept.
 */
@Component({
  selector: 'app-pagination',
  imports: [RouterLink],
  template: `
    @if (totalPages() > 1) {
      <nav class="flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
        @if (page() > 1) {
          <a [routerLink]="[]" [queryParams]="params(page() - 1)" queryParamsHandling="merge" class="pager-btn px-3" rel="prev">
            <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
            <span class="hidden sm:inline">Previous</span>
          </a>
        }
        @for (item of items(); track $index) {
          @if (item === null) {
            <span class="px-1 text-slate-400" aria-hidden="true">…</span>
          } @else if (item === page()) {
            <span class="pager-btn" aria-current="page">{{ item }}</span>
          } @else {
            <a [routerLink]="[]" [queryParams]="params(item)" queryParamsHandling="merge" class="pager-btn" [attr.aria-label]="'Page ' + item">{{ item }}</a>
          }
        }
        @if (page() < totalPages()) {
          <a [routerLink]="[]" [queryParams]="params(page() + 1)" queryParamsHandling="merge" class="pager-btn px-3" rel="next">
            <span class="hidden sm:inline">Next</span>
            <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
          </a>
        }
      </nav>
    }
  `,
  styles: `
    .pager-btn {
      display: inline-flex;
      min-width: 2.5rem;
      height: 2.5rem;
      align-items: center;
      justify-content: center;
      gap: 0.25rem;
      border-radius: 0.5rem;
      border: 1px solid #e2e8f0;
      background: white;
      padding-inline: 0.75rem;
      font-size: 0.875rem;
      font-weight: 500;
      color: #334155;
      transition: all 150ms;
    }
    a.pager-btn:hover {
      border-color: #78bba9;
      color: #1d5347;
    }
    span.pager-btn {
      border-color: #236757;
      background: #236757;
      color: white;
    }
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();

  /** 1 … 4 5 6 … 20 (null = gap). */
  protected readonly items = computed<(number | null)[]>(() => {
    const page = this.page();
    const total = this.totalPages();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const items: (number | null)[] = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(total - 1, page + 1);
    if (start > 2) items.push(null);
    for (let i = start; i <= end; i++) items.push(i);
    if (end < total - 1) items.push(null);
    items.push(total);
    return items;
  });

  protected params(page: number): Record<string, number | null> {
    return { page: page === 1 ? null : page };
  }
}
