import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="container-page py-24 text-center">
      <p class="text-6xl font-bold text-brand-600">404</p>
      <h1 class="mt-4 text-2xl font-semibold text-slate-900">Page not found</h1>
      <a routerLink="/properties" class="btn-primary mt-8">Browse properties</a>
    </section>
  `,
})
export class NotFound {
  constructor() {
    inject(SeoService).set({ title: 'Page not found', noIndex: true });
  }
}
