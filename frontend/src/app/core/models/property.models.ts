// String unions mirror the backend enums (serialised as strings by the API).

export type PropertyStatus = 'Available' | 'Sold' | 'UnderConstruction';
export type FurnishingStatus = 'Unfurnished' | 'SemiFurnished' | 'FullyFurnished';
export type FacingDirection =
  | 'North' | 'South' | 'East' | 'West'
  | 'NorthEast' | 'NorthWest' | 'SouthEast' | 'SouthWest';
export type OwnershipType = 'Freehold' | 'Leasehold' | 'CooperativeSociety' | 'PowerOfAttorney';
export type AreaUnit = 'SqFt' | 'SqMeter' | 'SqYard' | 'Acre';
export type PropertyImageType = 'Gallery' | 'FloorPlan';

/** Option lists for dropdowns (value = enum name, label = display text). */
export const PROPERTY_STATUSES: { value: PropertyStatus; label: string }[] = [
  { value: 'Available', label: 'Available' },
  { value: 'UnderConstruction', label: 'Under construction' },
  { value: 'Sold', label: 'Sold' },
];
export const FURNISHING_OPTIONS: { value: FurnishingStatus; label: string }[] = [
  { value: 'Unfurnished', label: 'Unfurnished' },
  { value: 'SemiFurnished', label: 'Semi-furnished' },
  { value: 'FullyFurnished', label: 'Fully furnished' },
];
export const FACING_OPTIONS: { value: FacingDirection; label: string }[] = [
  { value: 'North', label: 'North' },
  { value: 'South', label: 'South' },
  { value: 'East', label: 'East' },
  { value: 'West', label: 'West' },
  { value: 'NorthEast', label: 'North-east' },
  { value: 'NorthWest', label: 'North-west' },
  { value: 'SouthEast', label: 'South-east' },
  { value: 'SouthWest', label: 'South-west' },
];
export const OWNERSHIP_OPTIONS: { value: OwnershipType; label: string }[] = [
  { value: 'Freehold', label: 'Freehold' },
  { value: 'Leasehold', label: 'Leasehold' },
  { value: 'CooperativeSociety', label: 'Co-operative society' },
  { value: 'PowerOfAttorney', label: 'Power of attorney' },
];
export const AREA_UNITS: { value: AreaUnit; label: string }[] = [
  { value: 'SqFt', label: 'sq ft' },
  { value: 'SqMeter', label: 'sq m' },
  { value: 'SqYard', label: 'sq yd' },
  { value: 'Acre', label: 'acre' },
];

export function statusLabel(status: PropertyStatus): string {
  return PROPERTY_STATUSES.find((s) => s.value === status)?.label ?? status;
}

export function areaUnitLabel(unit: AreaUnit): string {
  return AREA_UNITS.find((u) => u.value === unit)?.label ?? unit;
}

export interface PropertyImage {
  id: number;
  url: string;
  caption: string | null;
  imageType: PropertyImageType;
  isCover: boolean;
  displayOrder: number;
}

/** Listing card (mirrors PropertyCardDto). */
export interface PropertySummary {
  id: number;
  propertyCode: string;
  slug: string;
  title: string;
  price: number;
  isNegotiable: boolean;
  status: PropertyStatus;
  categoryName: string;
  categorySlug: string;
  cityName: string;
  localityName: string;
  bhk: number | null;
  bathrooms: number | null;
  carpetArea: number | null;
  builtUpArea: number | null;
  plotArea: number | null;
  areaUnit: AreaUnit;
  coverImageUrl: string | null;
  isFeatured: boolean;
  createdAt: string;
}

/** Public search / filter query (bound to URL query params). */
export interface PropertySearchQuery {
  q?: string;
  category?: string;   // category slug
  city?: string;       // city slug
  locality?: string;   // locality slug
  minPrice?: number;
  maxPrice?: number;
  bhk?: number;
  status?: PropertyStatus;
  sort?: 'newest' | 'price-asc' | 'price-desc';
  page?: number;
  pageSize?: number;
}

export interface NamedLink {
  name: string;
  slug: string;
}

export interface PropertyAmenity {
  id: number;
  name: string;
  icon: string | null;
}

/** GET /api/properties/{slug}: the public property page (mirrors PropertyDetailDto). */
export interface PropertyDetail {
  id: number;
  propertyCode: string;
  slug: string;
  title: string;
  description: string | null;
  price: number;
  isNegotiable: boolean;
  status: PropertyStatus;
  category: NamedLink;
  parentCategory: NamedLink | null;
  stateName: string;
  city: NamedLink;
  locality: NamedLink;
  pincode: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  bhk: number | null;
  bathrooms: number | null;
  balconies: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  carpetArea: number | null;
  builtUpArea: number | null;
  plotArea: number | null;
  areaUnit: AreaUnit;
  furnishing: FurnishingStatus | null;
  coveredParking: number | null;
  openParking: number | null;
  facing: FacingDirection | null;
  reraNumber: string | null;
  ownershipType: OwnershipType | null;
  approvalDetails: string | null;
  isFeatured: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  amenities: PropertyAmenity[];
  /** Gallery first (cover first), then floor plans. */
  images: PropertyImage[];
  similar: PropertySummary[];
  createdAt: string;
  updatedAt: string | null;
}

export type EnquiryType = 'General' | 'SiteVisit' | 'CallBack';

/** POST /api/enquiries */
export interface CreateEnquiryRequest {
  propertyId: number;
  fullName: string;
  phone: string;
  email: string | null;
  message: string | null;
  type: EnquiryType;
  /** yyyy-MM-dd, site visits only. */
  preferredVisitDate: string | null;
  /** Honeypot: always empty for people. */
  website: string;
}

export function furnishingLabel(value: FurnishingStatus): string {
  return FURNISHING_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function facingLabel(value: FacingDirection): string {
  return FACING_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function ownershipLabel(value: OwnershipType): string {
  return OWNERSHIP_OPTIONS.find((o) => o.value === value)?.label ?? value;
}
