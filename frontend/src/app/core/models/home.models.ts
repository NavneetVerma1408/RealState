import { PropertySummary } from './property.models';

/** Website settings as key → value (see backend SiteSettingKeys). */
export type SiteSettings = Record<string, string>;

/** Category tree node. propertyCount covers listed properties, sub-categories included. */
export interface PublicCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  propertyCount: number;
  children: PublicCategory[];
}

/** Search budget band; a null bound is open-ended. */
export interface BudgetRangeOption {
  id: number;
  label: string;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface CityOption {
  id: number;
  stateId: number;
  name: string;
  slug: string;
}

export interface LocalityOption {
  id: number;
  cityId: number;
  name: string;
  slug: string;
  pincode: string | null;
}

export interface PopularCity {
  id: number;
  name: string;
  slug: string;
  stateName: string;
  imageUrl: string | null;
  propertyCount: number;
}

export interface PopularLocality {
  id: number;
  name: string;
  slug: string;
  cityId: number;
  cityName: string;
  citySlug: string;
  propertyCount: number;
}

export interface PopularLocations {
  cities: PopularCity[];
  localities: PopularLocality[];
}

export interface HomeStats {
  listedProperties: number;
  soldProperties: number;
  cities: number;
  localities: number;
}

/** GET /api/home: everything the home page renders. */
export interface HomePage {
  settings: SiteSettings;
  stats: HomeStats;
  /** Categories flagged "show on home", flat. */
  categories: PublicCategory[];
  /** Full active category tree, for the search dropdown. */
  searchCategories: PublicCategory[];
  searchCities: CityOption[];
  budgetRanges: BudgetRangeOption[];
  featured: PropertySummary[];
  latest: PropertySummary[];
  popularLocations: PopularLocations;
}

/** GET /api/search-options: filters for the property listing pages. */
export interface SearchOptions {
  categories: PublicCategory[];
  cities: CityOption[];
  budgetRanges: BudgetRangeOption[];
}
