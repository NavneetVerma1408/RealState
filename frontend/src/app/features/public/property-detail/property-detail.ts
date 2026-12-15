import { Component, computed, effect, inject, input } from '@angular/core';

import { SeoService } from '../../../core/services/seo.service';
import { shareLinks, whatsappLink } from '../../../core/utils/share.utils';
import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

/** Property details page: /property/:slug */
@Component({
  selector: 'app-property-detail',
  imports: [PagePlaceholder],
  template: `
    <div class="container-page py-10">
      <app-page-placeholder
        [title]="'Property: ' + slug()"
        description="Full property details will be loaded by slug from the API."
        [features]="features"
      >
        <div class="mt-6 flex flex-wrap gap-3">
          <a class="btn bg-whatsapp text-white" [href]="whatsapp()" target="_blank" rel="noopener">Enquire on WhatsApp</a>
          <a class="btn-outline" [href]="share().facebook" target="_blank" rel="noopener">Share on Facebook</a>
          <a class="btn-outline" [href]="share().whatsapp" target="_blank" rel="noopener">Share on WhatsApp</a>
        </div>
      </app-page-placeholder>
    </div>
  `,
})
export class PropertyDetailPage {
  readonly slug = input.required<string>();

  private readonly seo = inject(SeoService);

  protected readonly features = [
    'Image gallery with cover image',
    'Price & negotiable status',
    'Location with Google Map',
    'BHK, bathrooms, balconies, floors',
    'Carpet / built-up / plot area',
    'Amenities & features',
    'Floor plans',
    'RERA & legal details',
    'Enquiry & site-visit form',
    'WhatsApp enquiry & social sharing',
  ];

  protected readonly path = computed(() => `/property/${this.slug()}`);
  protected readonly share = computed(() => shareLinks(this.path(), 'Check out this property'));
  protected readonly whatsapp = computed(() =>
    whatsappLink(`Hi, I'm interested in this property: ${this.path()}`),
  );

  constructor() {
    // Replace with the property's MetaTitle / MetaDescription / cover image once loaded.
    effect(() => this.seo.set({ title: 'Property Details', path: this.path(), type: 'article' }));
  }
}
