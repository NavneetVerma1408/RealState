import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/api.models';
import { CreateContactMessageRequest } from '../models/enquiry.models';
import { HomePage, HomeStats, LocalityOption, PopularLocations, PublicCategory, SearchOptions, SiteSettings } from '../models/home.models';
import { CreateEnquiryRequest, PropertyDetail, PropertySearchQuery, PropertySummary } from '../models/property.models';
import { toHttpParams } from '../utils/api.utils';

/** Anonymous endpoints used by the public website. */
@Injectable({ providedIn: 'root' })
export class PublicApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  getHome(): Observable<HomePage> {
    return this.http.get<HomePage>(`${this.base}/home`);
  }

  /** Live figures: listed / sold properties, cities and localities. */
  getStats(): Observable<HomeStats> {
    return this.http.get<HomeStats>(`${this.base}/stats`);
  }

  getSettings(): Observable<SiteSettings> {
    return this.http.get<SiteSettings>(`${this.base}/settings`);
  }

  getCategories(): Observable<PublicCategory[]> {
    return this.http.get<PublicCategory[]>(`${this.base}/categories`);
  }

  /** Cities and localities flagged popular, with listed property counts. */
  getPopularLocations(): Observable<PopularLocations> {
    return this.http.get<PopularLocations>(`${this.base}/locations/popular`);
  }

  getLocalities(cityId: number): Observable<LocalityOption[]> {
    return this.http.get<LocalityOption[]>(`${this.base}/locations/cities/${cityId}/localities`);
  }

  searchProperties(query: PropertySearchQuery): Observable<PagedResult<PropertySummary>> {
    return this.http.get<PagedResult<PropertySummary>>(`${this.base}/properties`, {
      params: toHttpParams(query),
    });
  }

  private searchOptions$?: Observable<SearchOptions>;

  /** Listing filters (category tree, cities, budgets). Cached: they rarely change during a visit. */
  getSearchOptions(): Observable<SearchOptions> {
    this.searchOptions$ ??= this.http.get<SearchOptions>(`${this.base}/search-options`).pipe(
      catchError((err) => {
        this.searchOptions$ = undefined; // retry on the next call
        return throwError(() => err);
      }),
      shareReplay(1),
    );
    return this.searchOptions$;
  }

  /** Published property by slug (404 when it does not exist or is unpublished). */
  getProperty(slug: string): Observable<PropertyDetail> {
    return this.http.get<PropertyDetail>(`${this.base}/properties/${encodeURIComponent(slug)}`);
  }

  createEnquiry(request: CreateEnquiryRequest): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.base}/enquiries`, request);
  }

  sendContactMessage(request: CreateContactMessageRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/contact`, request);
  }
}
