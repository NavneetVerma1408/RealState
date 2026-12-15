import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-reports',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Reports {
  protected readonly title = 'Reports';
  protected readonly description = 'Property and enquiry reports.';
  protected readonly features = [
    'Property report (by status, category, city)',
    'Enquiry report (by date range, status, property)',
    'Export to Excel / CSV',
  ];
}
