import { Component } from '@angular/core';

import { PagePlaceholder } from '../../../shared/components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-settings',
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="title" [description]="description" [features]="features" />`,
})
export class Settings {
  protected readonly title = 'Website Settings';
  protected readonly description = 'Logo, contact details, social links and website content.';
  protected readonly features = [
    'Logo & site name',
    'Phone, email, WhatsApp, address',
    'Social links',
    'About Us content',
    'Default SEO meta',
  ];
}
