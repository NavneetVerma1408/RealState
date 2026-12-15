import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-admin-property-list',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class AdminPropertyList {
  protected readonly title = 'Properties';
  protected readonly description = 'Add, edit, delete (soft delete) and view properties.';
  protected readonly features = [
    'Search & filter by code, status, category, city',
    'Status: Available / Sold / Under Construction',
    'Soft delete keeps history',
    'Link to add / edit property',
  ];
}
