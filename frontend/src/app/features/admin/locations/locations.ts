import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-locations',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Locations {
  protected readonly title = 'Locations';
  protected readonly description = 'Manage states, cities and localities.';
  protected readonly features = [
    'States',
    'Cities (popular flag, image)',
    'Localities (pincode, popular flag)',
  ];
}
