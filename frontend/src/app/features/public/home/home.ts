import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { BudgetRangeOption, HomePage, LocalityOption, SiteSettings } from '../../../core/models/home.models';
import { PublicApi } from '../../../core/services/public-api.service';
import { SeoService } from '../../../core/services/seo.service';
import { SiteService } from '../../../core/services/site.service';
import { whatsappLink } from '../../../core/utils/share.utils';
import { PropertyCard } from '../../../shared/components/property-card/property-card';
import { SelectField, SelectOption } from '../../../shared/components/select/select';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { MediaUrlPipe } from '../../../shared/pipes/media-url.pipe';

/**
 * Home page. Everything comes from GET /api/home: texts and images from Website Settings,
 * categories, cities, budget ranges, featured / latest properties and popular locations.
 */
@Component({
  selector: 'app-home',
  imports: [FormsModule, RouterLink, DecimalPipe, RevealDirective, PropertyCard, MediaUrlPipe, SelectField],
  templateUrl: './home.html',
})
export class Home {
  private readonly api = inject(PublicApi);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly site = inject(SiteService);

  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly data = signal<HomePage | null>(null);

  protected readonly settings = computed<SiteSettings>(() => this.data()?.settings ?? {});

  protected readonly stats = computed(() => {
    const s = this.data()?.stats;
    if (!s) return [];
    return [
      { label: 'Properties for sale', value: s.listedProperties },
      { label: 'Cities', value: s.cities },
      { label: 'Localities', value: s.localities },
      { label: 'Properties sold', value: s.soldProperties },
    ].filter((x) => x.value > 0);
  });

  protected readonly contact = computed(() => {
    const s = this.settings();
    const phone = s['Phone'];
    const whatsapp = s['WhatsAppNumber'];
    return {
      phone,
      phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null,
      whatsappHref: whatsapp ? whatsappLink('Hi, I am looking for a property.', whatsapp) : null,
    };
  });

  // ---- Search form ----------------------------------------------------------

  protected readonly search = {
    city: null as string | null,
    locality: null as string | null,
    category: null as string | null,
    budget: null as number | null,
  };
  protected readonly localities = signal<LocalityOption[]>([]);
  protected readonly localitiesLoading = signal(false);

  protected readonly cityOptions = computed<SelectOption<string>[]>(() =>
    (this.data()?.searchCities ?? []).map((c) => ({ value: c.slug, label: c.name })),
  );

  protected readonly localityOptions = computed<SelectOption<string>[]>(() =>
    this.localities().map((l) => ({ value: l.slug, label: l.name, hint: l.pincode ?? undefined })),
  );

  /** Parents with sub-types become a group ("All Residential", Apartment, Villa…). */
  protected readonly categoryOptions = computed<SelectOption<string>[]>(() =>
    (this.data()?.searchCategories ?? []).flatMap((c) =>
      c.children.length
        ? [
            { value: c.slug, label: `All ${c.name}`, group: c.name },
            ...c.children.map((child) => ({ value: child.slug, label: child.name, group: c.name })),
          ]
        : [{ value: c.slug, label: c.name }],
    ),
  );

  protected readonly budgetOptions = computed<SelectOption<number>[]>(() =>
    (this.data()?.budgetRanges ?? []).map((b) => ({ value: b.id, label: b.label })),
  );

  constructor() {
    this.seo.set({
      title: 'Buy Apartments, Villas, Plots & Commercial Properties',
      description: 'Browse properties for sale. Search by city, locality, property type and budget.',
      path: '/',
    });
    this.load();
  }

  protected load(): void {
    this.status.set('loading');
    this.api.getHome().subscribe({
      next: (data) => {
        this.data.set(data);
        this.status.set('ready');
        this.site.applySettings(data.settings);
        this.applySeo(data.settings);
      },
      error: () => this.status.set('error'),
    });
  }

  /** Shorthand for template texts: setting value, or the fallback when empty. */
  protected text(key: string, fallback = ''): string {
    return this.settings()[key] || fallback;
  }

  protected onCityChange(citySlug: string | null): void {
    this.search.locality = null;
    this.localities.set([]);

    const city = this.data()?.searchCities.find((c) => c.slug === citySlug);
    if (!city) return;

    this.localitiesLoading.set(true);
    this.api.getLocalities(city.id).subscribe({
      next: (localities) => {
        // Ignore a late response if the visitor has already picked another city.
        if (this.search.city === citySlug) this.localities.set(localities);
        this.localitiesLoading.set(false);
      },
      error: () => this.localitiesLoading.set(false),
    });
  }

  protected onSearch(): void {
    const { city, locality, category, budget } = this.search;
    const range: BudgetRangeOption | undefined = this.data()?.budgetRanges.find((b) => b.id === budget);

    this.router.navigate(category ? ['/properties', category] : ['/properties'], {
      queryParams: {
        city: city || null,
        locality: locality || null,
        minPrice: range?.minPrice ?? null,
        maxPrice: range?.maxPrice ?? null,
      },
    });
  }

  private applySeo(settings: SiteSettings): void {
    const title = settings['DefaultMetaTitle'];
    this.seo.set({
      title: title || 'Buy Apartments, Villas, Plots & Commercial Properties',
      exactTitle: !!title,
      description: settings['DefaultMetaDescription'] || undefined,
      image: settings['HeroImageUrl'] || undefined,
      path: '/',
    });
  }
}
