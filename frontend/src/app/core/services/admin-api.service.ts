import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, map, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  AdminCityOption,
  AdminLocalityOption,
  AdminProperty,
  AdminPropertyListItem,
  AdminPropertyQuery,
  Amenity,
  AmenityOption,
  BudgetRange,
  Category,
  City,
  Locality,
  SaveAmenityRequest,
  SaveBudgetRangeRequest,
  SaveCategoryRequest,
  SaveCityRequest,
  SaveLocalityRequest,
  SavePropertyRequest,
  SaveStateRequest,
  SiteSetting,
  State,
} from '../models/admin.models';
import { PagedResult } from '../models/api.models';
import {
  AdminCreateEnquiryRequest,
  ContactMessage,
  ContactMessageQuery,
  CustomerDetail,
  CustomerListItem,
  Enquiry,
  EnquiryQuery,
  EnquirySummary,
  PropertyOption,
  SaveCustomerRequest,
  UpdateEnquiryRequest,
} from '../models/enquiry.models';
import { PropertyImage, PropertyImageType } from '../models/property.models';
import { toHttpParams } from '../utils/api.utils';
import { optimizeImage } from '../utils/image.utils';

/** Folders accepted by POST /api/admin/uploads. */
export type UploadFolder = 'categories' | 'cities' | 'site';

/** Admin panel endpoints (JWT added by the auth interceptor). */
@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin`;
  private readonly publicBase = environment.apiUrl;

  // ---- Uploads --------------------------------------------------------------

  /** Uploads an image (resized and converted to WebP first, see optimizeImage). */
  uploadImage(file: File, folder: UploadFolder): Observable<string> {
    return from(optimizeImage(file)).pipe(
      switchMap((optimized) => {
        const body = new FormData();
        body.append('file', optimized);
        body.append('folder', folder);
        return this.http.post<{ url: string }>(`${this.base}/uploads`, body);
      }),
      map((r) => r.url),
    );
  }

  // ---- Categories -----------------------------------------------------------

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.base}/categories`);
  }
  createCategory(body: SaveCategoryRequest): Observable<Category> {
    return this.http.post<Category>(`${this.base}/categories`, body);
  }
  updateCategory(id: number, body: SaveCategoryRequest): Observable<Category> {
    return this.http.put<Category>(`${this.base}/categories/${id}`, body);
  }
  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/categories/${id}`);
  }

  // ---- States ---------------------------------------------------------------

  getStates(): Observable<State[]> {
    return this.http.get<State[]>(`${this.base}/states`);
  }
  createState(body: SaveStateRequest): Observable<State> {
    return this.http.post<State>(`${this.base}/states`, body);
  }
  updateState(id: number, body: SaveStateRequest): Observable<State> {
    return this.http.put<State>(`${this.base}/states/${id}`, body);
  }
  deleteState(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/states/${id}`);
  }

  // ---- Cities ---------------------------------------------------------------

  getCities(query: { page?: number; pageSize?: number; stateId?: number | null; search?: string }): Observable<PagedResult<City>> {
    return this.http.get<PagedResult<City>>(`${this.base}/cities`, { params: toHttpParams(query) });
  }
  getCityOptions(): Observable<AdminCityOption[]> {
    return this.http.get<AdminCityOption[]>(`${this.base}/cities/options`);
  }
  createCity(body: SaveCityRequest): Observable<City> {
    return this.http.post<City>(`${this.base}/cities`, body);
  }
  updateCity(id: number, body: SaveCityRequest): Observable<City> {
    return this.http.put<City>(`${this.base}/cities/${id}`, body);
  }
  deleteCity(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/cities/${id}`);
  }

  // ---- Localities -----------------------------------------------------------

  getLocalities(query: { page?: number; pageSize?: number; cityId?: number | null; search?: string }): Observable<PagedResult<Locality>> {
    return this.http.get<PagedResult<Locality>>(`${this.base}/localities`, { params: toHttpParams(query) });
  }
  getLocalityOptions(cityId: number): Observable<AdminLocalityOption[]> {
    return this.http.get<AdminLocalityOption[]>(`${this.base}/localities/options`, { params: { cityId } });
  }
  createLocality(body: SaveLocalityRequest): Observable<Locality> {
    return this.http.post<Locality>(`${this.base}/localities`, body);
  }
  updateLocality(id: number, body: SaveLocalityRequest): Observable<Locality> {
    return this.http.put<Locality>(`${this.base}/localities/${id}`, body);
  }
  deleteLocality(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/localities/${id}`);
  }

  // ---- Budget ranges --------------------------------------------------------

  getBudgetRanges(): Observable<BudgetRange[]> {
    return this.http.get<BudgetRange[]>(`${this.base}/budget-ranges`);
  }
  createBudgetRange(body: SaveBudgetRangeRequest): Observable<BudgetRange> {
    return this.http.post<BudgetRange>(`${this.base}/budget-ranges`, body);
  }
  updateBudgetRange(id: number, body: SaveBudgetRangeRequest): Observable<BudgetRange> {
    return this.http.put<BudgetRange>(`${this.base}/budget-ranges/${id}`, body);
  }
  deleteBudgetRange(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/budget-ranges/${id}`);
  }

  // ---- Amenities ------------------------------------------------------------

  /** Active amenities (public lookup), for the property form checkboxes. */
  getAmenityOptions(): Observable<AmenityOption[]> {
    return this.http.get<AmenityOption[]>(`${this.publicBase}/amenities`);
  }
  getAmenities(): Observable<Amenity[]> {
    return this.http.get<Amenity[]>(`${this.base}/amenities`);
  }
  createAmenity(body: SaveAmenityRequest): Observable<Amenity> {
    return this.http.post<Amenity>(`${this.base}/amenities`, body);
  }
  updateAmenity(id: number, body: SaveAmenityRequest): Observable<Amenity> {
    return this.http.put<Amenity>(`${this.base}/amenities/${id}`, body);
  }
  deleteAmenity(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/amenities/${id}`);
  }

  // ---- Properties -----------------------------------------------------------

  getProperties(query: AdminPropertyQuery): Observable<PagedResult<AdminPropertyListItem>> {
    return this.http.get<PagedResult<AdminPropertyListItem>>(`${this.base}/properties`, {
      params: toHttpParams(query),
    });
  }
  getProperty(id: number): Observable<AdminProperty> {
    return this.http.get<AdminProperty>(`${this.base}/properties/${id}`);
  }
  createProperty(body: SavePropertyRequest): Observable<AdminProperty> {
    return this.http.post<AdminProperty>(`${this.base}/properties`, body);
  }
  updateProperty(id: number, body: SavePropertyRequest): Observable<AdminProperty> {
    return this.http.put<AdminProperty>(`${this.base}/properties/${id}`, body);
  }
  deleteProperty(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/properties/${id}`);
  }

  setFeatured(id: number, isFeatured: boolean): Observable<void> {
    return this.http.put<void>(`${this.base}/properties/${id}/featured`, { isFeatured });
  }
  reorderFeatured(ids: number[]): Observable<void> {
    return this.http.put<void>(`${this.base}/properties/featured/order`, { ids });
  }

  // ---- Property images ------------------------------------------------------

  /** Uploads photos or floor plans (each resized and converted to WebP first, see optimizeImage). */
  uploadPropertyImages(id: number, files: File[], imageType: PropertyImageType): Observable<PropertyImage[]> {
    return from(Promise.all(files.map((f) => optimizeImage(f)))).pipe(
      switchMap((optimized) => {
        const body = new FormData();
        optimized.forEach((f) => body.append('files', f));
        body.append('imageType', imageType);
        return this.http.post<PropertyImage[]>(`${this.base}/properties/${id}/images`, body);
      }),
    );
  }
  updatePropertyImage(id: number, imageId: number, body: { caption: string | null; imageType: PropertyImageType }): Observable<PropertyImage[]> {
    return this.http.put<PropertyImage[]>(`${this.base}/properties/${id}/images/${imageId}`, body);
  }
  setCoverImage(id: number, imageId: number): Observable<PropertyImage[]> {
    return this.http.put<PropertyImage[]>(`${this.base}/properties/${id}/images/${imageId}/cover`, {});
  }
  reorderImages(id: number, ids: number[]): Observable<PropertyImage[]> {
    return this.http.put<PropertyImage[]>(`${this.base}/properties/${id}/images/order`, { ids });
  }
  deletePropertyImage(id: number, imageId: number): Observable<PropertyImage[]> {
    return this.http.delete<PropertyImage[]>(`${this.base}/properties/${id}/images/${imageId}`);
  }

  getPropertyOptions(): Observable<PropertyOption[]> {
    return this.http.get<PropertyOption[]>(`${this.base}/properties/options`);
  }

  // ---- Enquiries ------------------------------------------------------------

  getEnquiries(query: EnquiryQuery): Observable<PagedResult<Enquiry>> {
    return this.http.get<PagedResult<Enquiry>>(`${this.base}/enquiries`, { params: toHttpParams(query) });
  }
  getEnquirySummary(): Observable<EnquirySummary> {
    return this.http.get<EnquirySummary>(`${this.base}/enquiries/summary`);
  }
  getEnquiry(id: number): Observable<Enquiry> {
    return this.http.get<Enquiry>(`${this.base}/enquiries/${id}`);
  }
  createEnquiry(body: AdminCreateEnquiryRequest): Observable<Enquiry> {
    return this.http.post<Enquiry>(`${this.base}/enquiries`, body);
  }
  updateEnquiry(id: number, body: UpdateEnquiryRequest): Observable<Enquiry> {
    return this.http.put<Enquiry>(`${this.base}/enquiries/${id}`, body);
  }
  deleteEnquiry(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/enquiries/${id}`);
  }

  // ---- Customers ------------------------------------------------------------

  getCustomers(query: { page?: number; pageSize?: number; search?: string }): Observable<PagedResult<CustomerListItem>> {
    return this.http.get<PagedResult<CustomerListItem>>(`${this.base}/customers`, { params: toHttpParams(query) });
  }
  getCustomer(id: number): Observable<CustomerDetail> {
    return this.http.get<CustomerDetail>(`${this.base}/customers/${id}`);
  }
  updateCustomer(id: number, body: SaveCustomerRequest): Observable<CustomerDetail> {
    return this.http.put<CustomerDetail>(`${this.base}/customers/${id}`, body);
  }

  // ---- Contact messages -----------------------------------------------------

  getContactMessages(query: ContactMessageQuery): Observable<PagedResult<ContactMessage>> {
    return this.http.get<PagedResult<ContactMessage>>(`${this.base}/contact-messages`, { params: toHttpParams(query) });
  }
  setContactMessageRead(id: number, isRead: boolean): Observable<ContactMessage> {
    return this.http.put<ContactMessage>(`${this.base}/contact-messages/${id}/read`, { isRead });
  }
  deleteContactMessage(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/contact-messages/${id}`);
  }

  // ---- Settings -------------------------------------------------------------

  getSettings(): Observable<SiteSetting[]> {
    return this.http.get<SiteSetting[]>(`${this.base}/settings`);
  }
  updateSettings(values: Record<string, string>): Observable<SiteSetting[]> {
    return this.http.put<SiteSetting[]>(`${this.base}/settings`, { values });
  }
}
