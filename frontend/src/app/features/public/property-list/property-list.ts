import { Component, RESPONSE_INIT, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { PagedResult } from '../../../core/models/api.models';
import { LocalityOption, PublicCategory, SearchOptions } from '../../../core/models/home.models';
import { PropertySearchQuery, PropertyStatus, PropertySummary } from '../../../core/models/property.models';
import { PublicApi } from '../../../core/services/public-api.service';
import { SeoService } from '../../../core/services/seo.service';
import { SiteService } from '../../../core/services/site.service';
import { listingCommands, listingPath } from '../../../core/utils/listing.utils';
import { formatPrice } from '../../../core/utils/share.utils';
import { Crumb, breadcrumbSchema, graph, itemListSchema } from '../../../core/utils/structured-data';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { PropertyCard } from '../../../shared/components/property-card/property-card';
import { SelectField, SelectOption } from '../../../shared/components/select/select';

const PAGE_SIZE = 12;
type Sort = NonNullable<PropertySearchQuery['sort']>;

const SORT_OPTIONS: SelectOption<Sort>[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

const STATUS_FILTERS: { value: PropertyStatus | null; label: string }[] = [
  { value: null, label: 'Any' },
  { value: 'Available', label: 'Ready to move' },
  { value: 'UnderConstruction', label: 'Under construction' },
];

const BHK_FILTERS = [1, 2, 3, 4, 5];

interface CategoryMatch {
  node: PublicCategory;
  parent: PublicCategory | null;
}

interface Chip {
  label: string;
  count: number;
  link: string[];
  active: boolean;
}

/** Numeric query parameter, or undefined when missing / invalid. */
function num(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/**
 * Property listing: /properties[/:category][/in/:city[/:locality]] (see listing.utils.ts).
 * The URL is the single source of truth: type and location are path segments (indexable landing pages,
 * e.g. "Apartment for sale in Sauryapur, Ghaziabad"); the other filters are query parameters
 * (?q, minPrice, maxPrice, bhk, status, sort, page). Legacy ?city / ?locality query parameters still work.
 * Sold properties are not listed (backend rule).
 */
@Component({
  selector: 'app-property-list',
  imports: [FormsModule, RouterLink, PropertyCard, SelectField, Pagination],
  templateUrl: './property-list.html',
})
export class PropertyList {
  // Route param and query params (withComponentInputBinding).
  readonly category = input<string>();
  readonly q = input<string>();
  readonly city = input<string>();
  readonly locality = input<string>();
  readonly minPrice = input<string>();
  readonly maxPrice = input<string>();
  readonly bhk = input<string>();
  readonly status = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();

  private readonly api = inject(PublicApi);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly site = inject(SiteService);
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly statusFilters = STATUS_FILTERS;
  protected readonly bhkFilters = BHK_FILTERS;

  protected readonly options = signal<SearchOptions | null>(null);
  protected readonly result = signal<PagedResult<PropertySummary> | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly localities = signal<LocalityOption[]>([]);
  /** Slug of the city whose localities are in `localities` (null while loading or after an error). */
  private readonly localitiesCity = signal<string | null>(null);
  protected readonly showFilters = signal(false);
  private readonly reloadToken = signal(0);

  /** Search box text; reset whenever the URL's q changes. */
  protected readonly searchText = linkedSignal(() => this.q() ?? '');

  // ---- Query derived from the URL -------------------------------------------

  protected readonly query = computed<PropertySearchQuery>(() => {
    const status = this.status();
    const sort = this.sort();
    return {
      q: this.q()?.trim() || undefined,
      category: this.category() || undefined,
      city: this.city() || undefined,
      locality: (this.city() && this.locality()) || undefined,
      minPrice: num(this.minPrice()),
      maxPrice: num(this.maxPrice()),
      bhk: num(this.bhk()),
      status: status === 'Available' || status === 'UnderConstruction' ? status : undefined,
      sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as Sort) : undefined,
      page: Math.max(1, Math.floor(num(this.page()) ?? 1)),
      pageSize: PAGE_SIZE,
    };
  });

  /** The category of the URL, found in the tree (null for /properties or an unknown slug). */
  protected readonly categoryMatch = computed<CategoryMatch | null>(() => {
    const slug = this.category();
    const tree = this.options()?.categories ?? [];
    if (!slug) return null;
    for (const node of tree) {
      if (node.slug === slug) return { node, parent: null };
      const child = node.children.find((c) => c.slug === slug);
      if (child) return { node: child, parent: node };
    }
    return null;
  });

  protected readonly categoryNotFound = computed(() => !!this.category() && !!this.options() && !this.categoryMatch());

  protected readonly cityName = computed(() => this.options()?.cities.find((c) => c.slug === this.query().city)?.name ?? null);
  protected readonly localityName = computed(() => this.localities().find((l) => l.slug === this.query().locality)?.name ?? null);

  /** Unknown city, or a locality that is not in the (loaded) list of the city. */
  protected readonly locationNotFound = computed(() => {
    const { city, locality } = this.query();
    if (!city || !this.options()) return false;
    if (!this.cityName()) return true;
    return !!locality && this.localitiesCity() === city && !this.localityName();
  });

  protected readonly notFound = computed(() => this.categoryNotFound() || this.locationNotFound());

  protected readonly place = computed(() => [this.localityName(), this.cityName()].filter(Boolean).join(', '));

  protected readonly heading = computed(() => {
    const name = this.categoryMatch()?.node.name;
    const base = name ? `${name} properties for sale` : 'Properties for sale';
    return this.place() ? `${base} in ${this.place()}` : base;
  });

  /** Canonical path of this page: type and location only (filters, sort and keyword are variations of it). */
  private readonly canonicalPath = computed(() => {
    const { city, locality } = this.query();
    const validCity = this.cityName() ? city : null;
    return listingPath(this.categoryMatch()?.node.slug, validCity, validCity && this.localityName() ? locality : null);
  });

  protected readonly crumbs = computed<Crumb[]>(() => {
    const match = this.categoryMatch();
    const { city, locality } = this.query();
    const crumbs: Crumb[] = [
      { name: 'Home', path: '/' },
      { name: 'Properties', path: '/properties' },
    ];
    if (match?.parent) crumbs.push({ name: match.parent.name, path: listingPath(match.parent.slug) });
    if (match) crumbs.push({ name: match.node.name, path: listingPath(match.node.slug) });
    const cityName = this.cityName();
    const localityName = this.localityName();
    if (cityName) crumbs.push({ name: cityName, path: listingPath(match?.node.slug, city) });
    if (cityName && localityName) crumbs.push({ name: localityName, path: listingPath(match?.node.slug, city, locality) });
    return crumbs;
  });

  /** Opening paragraph: the category description, or a sentence with the page's keywords on location pages. */
  protected readonly intro = computed(() => {
    const match = this.categoryMatch();
    const place = this.place();
    if (!place) return match?.node.description ?? null;
    const total = this.result()?.totalCount;
    const type = match ? `${match.node.name.toLowerCase()} properties` : 'properties';
    const count = total ? `${total} ${total === 1 ? type.replace(/properties$/, 'property') : type}` : type;
    return (
      `Explore ${count} for sale in ${place}. Compare prices, photos, sizes and amenities, ` +
      `then contact ${this.site.siteName()} to book a site visit or get expert advice on buying in ${this.localityName() ?? this.cityName()}.`
    );
  });

  /** Sub-type chips: top-level types on /properties, children (or siblings) on a category page. */
  protected readonly chips = computed<Chip[]>(() => {
    const tree = this.options()?.categories ?? [];
    const match = this.categoryMatch();
    const group = match?.parent ?? (match?.node.children.length ? match.node : null);
    // Switching type keeps the location.
    const { city, locality } = this.query();
    const link = (slug: string | null) => listingCommands(slug, city, locality);

    if (group) {
      return [
        { label: `All ${group.name}`, count: group.propertyCount, link: link(group.slug), active: match?.node === group },
        ...group.children.map((c) => ({ label: c.name, count: c.propertyCount, link: link(c.slug), active: match?.node === c })),
      ];
    }
    const total = tree.reduce((sum, c) => sum + c.propertyCount, 0);
    return [
      { label: 'All', count: total, link: link(null), active: !match },
      ...tree.map((c) => ({ label: c.name, count: c.propertyCount, link: link(c.slug), active: match?.node === c })),
    ];
  });

  // ---- Filter dropdown options ----------------------------------------------

  protected readonly categoryOptions = computed<SelectOption<string>[]>(() =>
    (this.options()?.categories ?? []).flatMap((c) =>
      c.children.length
        ? [
            { value: c.slug, label: `All ${c.name}`, group: c.name },
            ...c.children.map((child) => ({ value: child.slug, label: child.name, group: c.name })),
          ]
        : [{ value: c.slug, label: c.name }],
    ),
  );

  protected readonly cityOptions = computed<SelectOption<string>[]>(() =>
    (this.options()?.cities ?? []).map((c) => ({ value: c.slug, label: c.name })),
  );

  protected readonly localityOptions = computed<SelectOption<string>[]>(() =>
    this.localities().map((l) => ({ value: l.slug, label: l.name, hint: l.pincode ?? undefined })),
  );

  /** Budget ranges; a min/max from the URL that matches no range shows as "Custom". */
  protected readonly budgetOptions = computed<SelectOption<number>[]>(() => {
    const options: SelectOption<number>[] = (this.options()?.budgetRanges ?? []).map((b) => ({ value: b.id, label: b.label }));
    if (this.budgetValue() === -1) options.push({ value: -1, label: this.customBudgetLabel() });
    return options;
  });

  protected readonly budgetValue = computed<number | null>(() => {
    const { minPrice, maxPrice } = this.query();
    if (minPrice === undefined && maxPrice === undefined) return null;
    const range = this.options()?.budgetRanges.find(
      (b) => (b.minPrice ?? undefined) === minPrice && (b.maxPrice ?? undefined) === maxPrice,
    );
    return range ? range.id : -1;
  });

  private readonly customBudgetLabel = computed(() => {
    const { minPrice, maxPrice } = this.query();
    if (minPrice !== undefined && maxPrice !== undefined) return `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;
    return minPrice !== undefined ? `Above ${formatPrice(minPrice)}` : `Under ${formatPrice(maxPrice ?? 0)}`;
  });

  /** Removable chips for every active filter (category is handled by the type chips). */
  protected readonly activeFilters = computed(() => {
    const q = this.query();
    const filters: { label: string; remove: () => void }[] = [];
    if (q.q) filters.push({ label: `“${q.q}”`, remove: () => this.update({ q: null }) });
    if (q.city) filters.push({ label: this.cityName() ?? q.city, remove: () => this.setCity(null) });
    if (q.locality) filters.push({ label: this.localityName() ?? q.locality, remove: () => this.setLocality(null) });
    if (this.budgetValue() !== null) {
      const label = this.budgetOptions().find((o) => o.value === this.budgetValue())?.label ?? this.customBudgetLabel();
      filters.push({ label, remove: () => this.update({ minPrice: null, maxPrice: null }) });
    }
    if (q.bhk) filters.push({ label: q.bhk >= 5 ? '5+ BHK' : `${q.bhk} BHK`, remove: () => this.update({ bhk: null }) });
    if (q.status) filters.push({ label: STATUS_FILTERS.find((s) => s.value === q.status)!.label, remove: () => this.update({ status: null }) });
    return filters;
  });

  constructor() {
    this.api.getSearchOptions().subscribe({
      next: (options) => this.options.set(options),
      error: () => this.options.set({ categories: [], cities: [], budgetRanges: [] }),
    });

    // Load results whenever the URL changes.
    effect((onCleanup) => {
      const query = this.query();
      this.reloadToken();
      const sub = untracked(() => {
        this.loading.set(true);
        this.failed.set(false);
        return this.api.searchProperties(query).subscribe({
          next: (result) => {
            this.result.set(result);
            this.loading.set(false);
          },
          error: () => {
            this.failed.set(true);
            this.loading.set(false);
          },
        });
      });
      onCleanup(() => sub.unsubscribe());
    });

    // Localities of the selected city.
    effect((onCleanup) => {
      const citySlug = this.query().city;
      const city = this.options()?.cities.find((c) => c.slug === citySlug);
      this.localitiesCity.set(null);
      if (!city) {
        this.localities.set([]);
        return;
      }
      const sub = this.api.getLocalities(city.id).subscribe({
        next: (localities) => {
          this.localities.set(localities);
          this.localitiesCity.set(city.slug);
        },
        error: () => this.localities.set([]),
      });
      onCleanup(() => sub.unsubscribe());
    });

    // SEO: once the category and location names (and the results) are known.
    effect(() => {
      if (!this.options()) return;
      if (this.notFound()) {
        if (this.responseInit) this.responseInit.status = 404;
        this.seo.set({ title: this.categoryNotFound() ? 'Property type not found' : 'Location not found', noIndex: true });
        return;
      }
      const match = this.categoryMatch();
      const name = match?.node.name;
      const place = this.place();
      const result = this.result();
      const page = this.query().page ?? 1;
      const title =
        `${name ? `${name} Properties` : 'Properties'} for Sale${place ? ` in ${place}` : ''}` + (page > 1 ? ` – Page ${page}` : '');
      const description = place
        ? this.intro()!
        : match?.node.description ||
          `Browse ${name ? name.toLowerCase() + ' ' : ''}properties for sale with photos, prices, specifications and locations. Search by city, locality and budget.`;
      this.seo.set({
        title,
        description: description.length > 160 ? description.slice(0, 157).trimEnd() + '…' : description,
        path: this.canonicalPath() + (page > 1 ? `?page=${page}` : ''),
        // Keyword searches and empty pages add nothing to search results.
        noIndex: !!this.query().q || result?.totalCount === 0,
        jsonLd: graph(
          breadcrumbSchema(this.crumbs()),
          result?.items.length ? itemListSchema(result.items, (page - 1) * PAGE_SIZE + 1) : null,
        ),
      });
    });
  }

  // ---- Actions (all of them only change the URL) ------------------------------

  /** Merges filter changes into the URL and goes back to page 1. */
  protected update(params: Record<string, string | number | null>): void {
    this.router.navigate([], { queryParams: { ...params, page: null }, queryParamsHandling: 'merge' });
  }

  /** Type and location are path segments; the other filters (query parameters) are kept, the page is reset. */
  private go(category: string | null | undefined, city: string | null | undefined, locality: string | null | undefined): void {
    this.router.navigate(listingCommands(category, city, locality), {
      queryParams: { page: null, city: null, locality: null }, // also drops legacy ?city / ?locality
      queryParamsHandling: 'merge',
    });
  }

  protected setCategory(slug: string | null): void {
    this.go(slug, this.query().city, this.query().locality);
  }

  protected setCity(slug: string | null): void {
    this.go(this.category(), slug, null);
  }

  protected setLocality(slug: string | null): void {
    this.go(this.category(), this.query().city, slug);
  }

  protected setBudget(id: number | null): void {
    if (id === -1) return; // the current custom range
    const range = this.options()?.budgetRanges.find((b) => b.id === id);
    this.update({ minPrice: range?.minPrice ?? null, maxPrice: range?.maxPrice ?? null });
  }

  protected toggleBhk(bhk: number): void {
    this.update({ bhk: this.query().bhk === bhk ? null : bhk });
  }

  protected submitSearch(): void {
    this.update({ q: this.searchText().trim() || null });
  }

  protected clearFilters(): void {
    this.router.navigate(this.categoryMatch() ? ['/properties', this.category()] : ['/properties']);
  }

  protected retry(): void {
    this.reloadToken.update((n) => n + 1);
  }
}
