import { Component, effect, inject, input } from '@angular/core';

import { SeoService } from '../../../core/services/seo.service';
import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

/**
 * Property listing: search, filters, sorting, pagination.
 * Route param + query params are bound to inputs (withComponentInputBinding).
 * Sold properties are excluded by default (business rule).
 */
@Component({
  selector: 'app-property-list',
  imports: [PagePlaceholder],
  template: `
    <div class="container-page py-10">
      <app-page-placeholder
        [title]="heading()"
        description="Filters are read from the URL so every search is shareable and indexable."
        [features]="features"
      >
        <pre class="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{{ debug() }}</pre>
      </app-page-placeholder>
    </div>
  `,
})
export class PropertyList {
  // Route param: /properties/:category
  readonly category = input<string>();
  // Query params: ?city=&locality=&minPrice=&maxPrice=&bhk=&sort=&page=
  readonly city = input<string>();
  readonly locality = input<string>();
  readonly minPrice = input<string>();
  readonly maxPrice = input<string>();
  readonly bhk = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();

  private readonly seo = inject(SeoService);

  protected readonly features = [
    'Search by city, locality, type and budget',
    'Filters: BHK, price range, status',
    'Sorting: newest, price low to high, high to low',
    'Pagination',
    'Property cards with cover image',
    'Sold properties hidden by default',
  ];

  constructor() {
    effect(() => {
      const category = this.category();
      this.seo.set({
        title: category ? `${this.titleCase(category)} for Sale` : 'Properties for Sale',
        description: 'Browse available properties for sale with photos, prices and locations.',
        path: category ? `/properties/${category}` : '/properties',
      });
    });
  }

  protected heading(): string {
    const c = this.category();
    return c ? `${this.titleCase(c)} for sale` : 'All properties for sale';
  }

  protected debug(): string {
    return JSON.stringify(
      { category: this.category(), city: this.city(), locality: this.locality(), minPrice: this.minPrice(),
        maxPrice: this.maxPrice(), bhk: this.bhk(), sort: this.sort(), page: this.page() },
      null,
      2,
    );
  }

  private titleCase(slug: string): string {
    return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
