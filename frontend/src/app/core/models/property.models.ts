// String unions mirror the backend enums (serialised as strings by the API).

export type PropertyStatus = 'Available' | 'Sold' | 'UnderConstruction';
export type FurnishingStatus = 'Unfurnished' | 'SemiFurnished' | 'FullyFurnished';
export type FacingDirection =
  | 'North' | 'South' | 'East' | 'West'
  | 'NorthEast' | 'NorthWest' | 'SouthEast' | 'SouthWest';
export type OwnershipType = 'Freehold' | 'Leasehold' | 'CooperativeSociety' | 'PowerOfAttorney';
export type AreaUnit = 'SqFt' | 'SqMeter' | 'SqYard' | 'Acre';
export type PropertyImageType = 'Gallery' | 'FloorPlan';

export interface PropertyImage {
  id: number;
  url: string;
  caption?: string;
  imageType: PropertyImageType;
  isCover: boolean;
  displayOrder: number;
}

/** Lightweight shape used by listing cards. */
export interface PropertySummary {
  id: number;
  propertyCode: string;
  slug: string;
  title: string;
  price: number;
  isNegotiable: boolean;
  status: PropertyStatus;
  categoryName: string;
  cityName: string;
  localityName: string;
  bhk?: number;
  bathrooms?: number;
  builtUpArea?: number;
  carpetArea?: number;
  plotArea?: number;
  areaUnit: AreaUnit;
  coverImageUrl?: string;
  isFeatured: boolean;
}

export interface PropertyDetail extends PropertySummary {
  description?: string;
  categoryId: number;
  cityId: number;
  localityId: number;
  stateName: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  balconies?: number;
  floorNumber?: number;
  totalFloors?: number;
  furnishing?: FurnishingStatus;
  coveredParking?: number;
  openParking?: number;
  facing?: FacingDirection;
  reraNumber?: string;
  ownershipType?: OwnershipType;
  approvalDetails?: string;
  metaTitle?: string;
  metaDescription?: string;
  images: PropertyImage[];
  amenities: { id: number; name: string; icon?: string }[];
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
