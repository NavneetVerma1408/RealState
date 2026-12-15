import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-categories',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Categories {
  protected readonly title = 'Categories';
  protected readonly description = 'Manage residential, commercial, plots, apartments, etc.';
  protected readonly features = [
    'Parent / child categories',
    'Slug, display order, active flag',
  ];
}
