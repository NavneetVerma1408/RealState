import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PropertySummary, areaUnitLabel, statusLabel } from '../../../core/models/property.models';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';
import { PricePipe } from '../../pipes/price.pipe';

/** Listing card: cover image, price, title, location and key specs. */
@Component({
  selector: 'app-property-card',
  imports: [RouterLink, MediaUrlPipe, PricePipe],
  template: `
    @let p = property();
    <a
      [routerLink]="['/property', p.slug]"
      class="group card flex h-full flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div class="relative aspect-[4/3] overflow-hidden bg-slate-100">
        @if (p.coverImageUrl) {
          <img
            [src]="p.coverImageUrl | mediaUrl"
            [alt]="p.title"
            [attr.loading]="priority() ? 'eager' : 'lazy'"
            [attr.fetchpriority]="priority() ? 'high' : null"
            class="size-full object-cover transition duration-500 group-hover:scale-105"
          />
        } @else {
          <div class="flex size-full items-center justify-center text-slate-300">
            <svg class="size-14" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" />
            </svg>
          </div>
        }
        <div class="absolute top-3 left-3 flex gap-2">
          <span class="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-brand-700 shadow-sm">{{ p.categoryName }}</span>
          @if (p.status !== 'Available') {
            <span class="rounded-full bg-accent-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">{{ status() }}</span>
          }
        </div>
        @if (showFeaturedBadge() && p.isFeatured) {
          <span class="absolute top-3 right-3 rounded-full bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">Featured</span>
        }
      </div>

      <div class="flex flex-1 flex-col p-4">
        <p class="text-xl font-bold text-slate-900">
          {{ p.price | price }}
          @if (p.isNegotiable) {
            <span class="ml-1 align-middle text-xs font-medium text-slate-500">Negotiable</span>
          }
        </p>
        <h3 class="mt-1 line-clamp-2 font-semibold text-slate-800 group-hover:text-brand-700">{{ p.title }}</h3>
        <p class="mt-1 flex items-center gap-1 text-sm text-slate-500">
          <svg class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
          </svg>
          {{ p.localityName }}, {{ p.cityName }}
        </p>

        @if (specs().length) {
          <ul class="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
            @for (s of specs(); track s) {
              <li>{{ s }}</li>
            }
          </ul>
        }
      </div>
    </a>
  `,
})
export class PropertyCard {
  readonly property = input.required<PropertySummary>();
  readonly showFeaturedBadge = input(false);
  /** Load the photo eagerly (cards in the first visible row). */
  readonly priority = input(false);

  protected readonly status = computed(() => statusLabel(this.property().status));

  /** "3 BHK", "2 Baths", "1,200 sq ft": the area shown is the most relevant one available. */
  protected readonly specs = computed(() => {
    const p = this.property();
    const specs: string[] = [];
    if (p.bhk) specs.push(`${p.bhk} BHK`);
    if (p.bathrooms) specs.push(`${p.bathrooms} Bath${p.bathrooms > 1 ? 's' : ''}`);
    const area = p.builtUpArea ?? p.carpetArea ?? p.plotArea;
    if (area) specs.push(`${new Intl.NumberFormat('en-IN').format(area)} ${areaUnitLabel(p.areaUnit)}`);
    return specs;
  });
}
