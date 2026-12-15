import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-property-form',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class PropertyForm {
  protected readonly title = 'Add / Edit Property';
  protected readonly description = 'All property fields grouped into sections.';
  protected readonly features = [
    'Basic details: title, description, unique property code',
    'Type, price, negotiable',
    'Location: state, city, locality, address, map pin',
    'Specifications: BHK, bathrooms, balconies, floors',
    'Area: carpet, built-up, plot',
    'Features: furnishing, parking, facing, amenities',
    'Images: multiple upload, single cover, reorder, floor plans',
    'Legal: RERA, ownership, approvals',
    'SEO: URL slug, meta title, meta description',
  ];
}
