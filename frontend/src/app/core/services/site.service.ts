import { Injectable, computed, inject, signal } from '@angular/core';

import { environment } from '../../../environments/environment';
import { PublicCategory, SiteSettings } from '../models/home.models';
import { listingCommands } from '../utils/listing.utils';
import { PublicApi } from './public-api.service';
import { SeoService } from './seo.service';

/**
 * Website-wide data for the public layout: settings (name, logo, contact, social links)
 * and the category menu. Loaded once per app instance (once per request during SSR).
 */
@Injectable({ providedIn: 'root' })
export class SiteService {
  private readonly api = inject(PublicApi);
  private readonly seo = inject(SeoService);

  readonly settings = signal<SiteSettings>({});
  readonly categories = signal<PublicCategory[]>([]);
  /** Popular cities and localities that have listings (footer links to their landing pages). */
  readonly locations = signal<{ name: string; link: string[] }[]>([]);

  readonly siteName = computed(() => this.settings()['SiteName'] || environment.siteName);

  private loaded = false;

  /** Loads settings and categories the first time it is called; later calls do nothing. */
  load(): void {
    if (this.loaded) return;
    this.loaded = true;

    this.api.getSettings().subscribe({
      next: (settings) => this.applySettings(settings),
      error: () => (this.loaded = false), // allow a retry on the next navigation
    });
    this.api.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });
    this.api.getPopularLocations().subscribe({
      next: ({ cities, localities }) =>
        this.locations.set(
          [
            ...cities.filter((c) => c.propertyCount > 0).map((c) => ({ name: `Property in ${c.name}`, link: listingCommands(null, c.slug) })),
            ...localities
              .filter((l) => l.propertyCount > 0)
              .map((l) => ({ name: `Property in ${l.name}, ${l.cityName}`, link: listingCommands(null, l.citySlug, l.slug) })),
          ].slice(0, 10),
        ),
      error: () => this.locations.set([]),
    });
  }

  /** Settings received with another response (e.g. GET /api/home) are fresher: use them. */
  applySettings(settings: SiteSettings): void {
    this.settings.set(settings);
    this.seo.setSite(settings);
  }

  setting(key: string): string {
    return this.settings()[key] ?? '';
  }
}
