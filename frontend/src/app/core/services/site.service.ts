import { Injectable, computed, inject, signal } from '@angular/core';

import { environment } from '../../../environments/environment';
import { PublicCategory, SiteSettings } from '../models/home.models';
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
  }

  /** Settings received with another response (e.g. GET /api/home) are fresher: use them. */
  applySettings(settings: SiteSettings): void {
    this.settings.set(settings);
    this.seo.setSiteName(settings['SiteName'] || environment.siteName);
  }

  setting(key: string): string {
    return this.settings()[key] ?? '';
  }
}
