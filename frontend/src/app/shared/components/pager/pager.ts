import { Component, input, output } from '@angular/core';

/** "Showing 1–20 of 57" with previous / next buttons, for paged admin tables. */
@Component({
  selector: 'app-pager',
  template: `
    @if (totalCount() > 0) {
      <div class="flex items-center justify-between gap-4 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
        <span>Showing {{ from() }}–{{ to() }} of {{ totalCount() }}</span>
        <div class="flex gap-2">
          <button type="button" class="btn-outline py-1.5" [disabled]="page() <= 1" (click)="pageChange.emit(page() - 1)">Previous</button>
          <button type="button" class="btn-outline py-1.5" [disabled]="page() >= totalPages()" (click)="pageChange.emit(page() + 1)">Next</button>
        </div>
      </div>
    }
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly totalCount = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();

  protected from(): number {
    return (this.page() - 1) * this.pageSize() + 1;
  }
  protected to(): number {
    return Math.min(this.page() * this.pageSize(), this.totalCount());
  }
}
