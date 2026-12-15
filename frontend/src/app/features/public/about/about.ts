import { Component, inject } from '@angular/core';

import { SeoService } from '../../../core/services/seo.service';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-about',
  imports: [RevealDirective],
  template: `
    <section class="container-page py-14">
      <h1 appReveal class="font-display text-3xl font-bold text-slate-900">About Us</h1>
      <!-- TODO: load AboutUsContent from Website Settings -->
      <p appReveal [revealDelay]="0.1" class="mt-4 max-w-3xl text-slate-600">
        Company profile and business information will be managed from the admin panel (Website Settings).
      </p>
    </section>
  `,
})
export class About {
  constructor() {
    inject(SeoService).set({
      title: 'About Us',
      description: 'Learn about our company and how we help you buy the right property.',
      path: '/about-us',
    });
  }
}
