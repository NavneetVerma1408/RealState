import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-featured',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Featured {
  protected readonly title = 'Featured Properties';
  protected readonly description = 'Choose and order the properties shown on the home page.';
  protected readonly features = [
    'Toggle featured',
    'Drag to reorder',
  ];
}
