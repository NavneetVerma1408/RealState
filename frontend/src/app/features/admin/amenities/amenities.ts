import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-amenities',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Amenities {
  protected readonly title = 'Amenities';
  protected readonly description = 'Manage property amenities.';
  protected readonly features = [
    'Name, icon, display order',
    'Active / inactive',
  ];
}
