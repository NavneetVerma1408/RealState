import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { SeoService } from '../../../core/services/seo.service';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-home',
  imports: [FormsModule, RouterLink, RevealDirective],
  templateUrl: './home.html',
})
export class Home {
  private readonly router = inject(Router);

  protected readonly search = { city: '', category: '', maxPrice: '' };

  protected readonly categories = [
    { name: 'Apartment', slug: 'apartment' },
    { name: 'Villa', slug: 'villa' },
    { name: 'Independent House', slug: 'independent-house' },
    { name: 'Plot', slug: 'plot' },
    { name: 'Commercial', slug: 'commercial' },
  ];

  protected readonly budgets = [
    { label: 'Up to ₹50 L', value: 5000000 },
    { label: 'Up to ₹1 Cr', value: 10000000 },
    { label: 'Up to ₹2 Cr', value: 20000000 },
    { label: 'Up to ₹5 Cr', value: 50000000 },
  ];

  constructor() {
    inject(SeoService).set({
      title: 'Buy Apartments, Villas, Plots & Commercial Properties',
      description: 'Browse verified properties for sale. Search by city, locality, property type and budget.',
      path: '/',
    });
  }

  protected onSearch(): void {
    const { city, category, maxPrice } = this.search;
    this.router.navigate(category ? ['/properties', category] : ['/properties'], {
      queryParams: { city: city || null, maxPrice: maxPrice || null },
    });
  }
}
