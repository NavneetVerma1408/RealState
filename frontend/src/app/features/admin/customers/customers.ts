import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-customers',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Customers {
  protected readonly title = 'Customers';
  protected readonly description = 'Customer details and enquiry history.';
  protected readonly features = [
    'Customer list & search',
    'Enquiry history per customer',
  ];
}
