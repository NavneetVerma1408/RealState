// Admin panel DTOs and requests (mirror the backend admin endpoints).

import {
  AreaUnit,
  FacingDirection,
  FurnishingStatus,
  OwnershipType,
  PropertyImage,
  PropertyStatus,
} from './property.models';

// ---- Categories -------------------------------------------------------------

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  showOnHome: boolean;
  parentId: number | null;
  parentName: string | null;
  childCount: number;
  propertyCount: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface SaveCategoryRequest {
  name: string;
  slug: string | null;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  showOnHome: boolean;
  parentId: number | null;
}

// ---- Locations --------------------------------------------------------------

export interface State {
  id: number;
  name: string;
  slug: string;
  isActive: boolean;
  cityCount: number;
}

export interface SaveStateRequest {
  name: string;
  slug: string | null;
  isActive: boolean;
}

export interface City {
  id: number;
  stateId: number;
  stateName: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  isPopular: boolean;
  isActive: boolean;
  localityCount: number;
  propertyCount: number;
}

export interface SaveCityRequest {
  stateId: number;
  name: string;
  slug: string | null;
  imageUrl: string | null;
  isPopular: boolean;
  isActive: boolean;
}

export interface Locality {
  id: number;
  cityId: number;
  cityName: string;
  stateName: string;
  name: string;
  slug: string;
  pincode: string | null;
  isPopular: boolean;
  isActive: boolean;
  propertyCount: number;
}

export interface SaveLocalityRequest {
  cityId: number;
  name: string;
  slug: string | null;
  pincode: string | null;
  isPopular: boolean;
  isActive: boolean;
}

export interface AdminCityOption {
  id: number;
  stateId: number;
  stateName: string;
  name: string;
  isActive: boolean;
}

export interface AdminLocalityOption {
  id: number;
  cityId: number;
  name: string;
  isActive: boolean;
}

// ---- Budget ranges ----------------------------------------------------------

export interface BudgetRange {
  id: number;
  label: string;
  minPrice: number | null;
  maxPrice: number | null;
  displayOrder: number;
  isActive: boolean;
}

export interface SaveBudgetRangeRequest {
  label: string;
  minPrice: number | null;
  maxPrice: number | null;
  displayOrder: number;
  isActive: boolean;
}

// ---- Amenities --------------------------------------------------------------

export interface AmenityOption {
  id: number;
  name: string;
  icon: string | null;
}

/** Admin list row (mirrors AmenityDto). */
export interface Amenity {
  id: number;
  name: string;
  /** Icon key from AMENITY_ICONS; empty = guessed from the name. */
  icon: string | null;
  displayOrder: number;
  isActive: boolean;
  /** Properties using it (deleted ones included). */
  propertyCount: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface SaveAmenityRequest {
  name: string;
  icon: string | null;
  displayOrder: number;
  isActive: boolean;
}

// ---- Properties -------------------------------------------------------------

export interface AdminPropertyListItem {
  id: number;
  propertyCode: string;
  title: string;
  slug: string;
  categoryName: string;
  cityName: string;
  localityName: string;
  price: number;
  status: PropertyStatus;
  isPublished: boolean;
  isFeatured: boolean;
  featuredOrder: number | null;
  coverImageUrl: string | null;
  imageCount: number;
  viewCount: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface AdminPropertyQuery {
  page?: number;
  pageSize?: number;
  sortBy?: 'createdAt' | 'price' | 'title' | 'featuredOrder';
  sortDescending?: boolean;
  search?: string;
  status?: PropertyStatus | null;
  categoryId?: number | null;
  cityId?: number | null;
  isFeatured?: boolean | null;
  isPublished?: boolean | null;
}

export interface SavePropertyRequest {
  propertyCode: string | null;
  title: string;
  description: string | null;
  categoryId: number;
  price: number;
  isNegotiable: boolean;
  cityId: number;
  localityId: number;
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
  status: PropertyStatus;
  isPublished: boolean;
  isFeatured: boolean;
  slug: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  amenityIds: number[];
}

export interface AdminProperty extends SavePropertyRequest {
  id: number;
  propertyCode: string;
  slug: string;
  stateId: number;
  featuredOrder: number | null;
  viewCount: number;
  images: PropertyImage[];
  createdAt: string;
  updatedAt: string | null;
}

// ---- Settings ---------------------------------------------------------------

export interface SiteSetting {
  key: string;
  value: string | null;
  group: string;
}
