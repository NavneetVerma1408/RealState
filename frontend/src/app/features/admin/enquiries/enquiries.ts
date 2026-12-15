import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-enquiries',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Enquiries {
  protected readonly title = 'Enquiries';
  protected readonly description = 'View, update and manage customer enquiries.';
  protected readonly features = [
    'Filter by status, type, property, date',
    'Update status & admin notes',
    'Site visit requests',
  ];
}
