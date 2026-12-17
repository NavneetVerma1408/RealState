import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, RESPONSE_INIT, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';
import {
  EnquiryType,
  PropertyDetail,
  areaUnitLabel,
  facingLabel,
  furnishingLabel,
  ownershipLabel,
  statusLabel,
} from '../../../core/models/property.models';
import { PublicApi } from '../../../core/services/public-api.service';
import { SeoService } from '../../../core/services/seo.service';
import { SiteService } from '../../../core/services/site.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { listingPath } from '../../../core/utils/listing.utils';
import { Crumb, breadcrumbSchema, graph, propertySchema } from '../../../core/utils/structured-data';
import { formatPrice, mapEmbedUrl, shareLinks, whatsappLink } from '../../../core/utils/share.utils';
import { loadVisitorDetails, saveVisitorDetails } from '../../../core/utils/visitor.utils';
import { AmenityIconComponent } from '../../../shared/components/amenity-icon/amenity-icon';
import { Lightbox, LightboxImage } from '../../../shared/components/lightbox/lightbox';
import { PropertyCard } from '../../../shared/components/property-card/property-card';
import { MediaUrlPipe } from '../../../shared/pipes/media-url.pipe';
import { PricePipe } from '../../../shared/pipes/price.pipe';

interface Fact {
  label: string;
  value: string;
}

const ENQUIRY_TYPES: { value: EnquiryType; label: string }[] = [
  { value: 'General', label: 'Get details' },
  { value: 'SiteVisit', label: 'Site visit' },
  { value: 'CallBack', label: 'Call back' },
];

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** Today as yyyy-MM-dd in the visitor's time zone (for the date input's min). */
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Property details page: /property/:slug. Everything comes from GET /api/properties/{slug}. */
@Component({
  selector: 'app-property-detail',
  imports: [RouterLink, ReactiveFormsModule, DatePipe, DecimalPipe, MediaUrlPipe, PricePipe, PropertyCard, Lightbox, AmenityIconComponent],
  templateUrl: './property-detail.html',
})
export class PropertyDetailPage {
  readonly slug = input.required<string>();

  private readonly api = inject(PublicApi);
  private readonly seo = inject(SeoService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly fb = inject(FormBuilder);
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });
  protected readonly site = inject(SiteService);

  protected readonly state = signal<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  protected readonly property = signal<PropertyDetail | null>(null);
  private readonly reloadToken = signal(0);

  // ---- Derived view data ------------------------------------------------------

  protected readonly gallery = computed(() => (this.property()?.images ?? []).filter((i) => i.imageType === 'Gallery'));
  protected readonly floorPlans = computed(() => (this.property()?.images ?? []).filter((i) => i.imageType === 'FloorPlan'));

  /** Photos shown in the header mosaic (up to 5). */
  protected readonly mosaic = computed(() => this.gallery().slice(0, 5));

  protected readonly viewer = signal<{ images: LightboxImage[]; start: number } | null>(null);

  protected readonly path = computed(() => `/property/${this.slug()}`);

  /** Home / Properties / [Parent] / Type / City / Locality / Property: every level is a landing page. */
  protected readonly crumbs = computed<Crumb[]>(() => {
    const p = this.property();
    if (!p) return [];
    const type = p.category.slug;
    const crumbs: Crumb[] = [
      { name: 'Home', path: '/' },
      { name: 'Properties', path: '/properties' },
    ];
    if (p.parentCategory) crumbs.push({ name: p.parentCategory.name, path: listingPath(p.parentCategory.slug) });
    crumbs.push(
      { name: p.category.name, path: listingPath(type) },
      { name: p.city.name, path: listingPath(type, p.city.slug) },
      { name: p.locality.name, path: listingPath(type, p.city.slug, p.locality.slug) },
      { name: p.title, path: this.path() },
    );
    return crumbs;
  });

  protected readonly locationLine = computed(() => {
    const p = this.property();
    if (!p) return '';
    const parts = [p.locality.name, p.city.name, p.stateName].join(', ');
    return p.pincode ? `${parts} ${p.pincode}` : parts;
  });

  protected readonly unit = computed(() => areaUnitLabel(this.property()?.areaUnit ?? 'SqFt'));

  /** The most relevant area for price-per-unit: built-up, then carpet, then plot. */
  private readonly mainArea = computed(() => {
    const p = this.property();
    return p ? (p.builtUpArea ?? p.carpetArea ?? p.plotArea) : null;
  });

  protected readonly pricePerUnit = computed(() => {
    const p = this.property();
    const area = this.mainArea();
    return p && area ? Math.round(p.price / area) : null;
  });

  /** Headline facts under the title. Only filled-in values are shown. */
  protected readonly keyFacts = computed<Fact[]>(() => {
    const p = this.property();
    if (!p) return [];
    const unit = this.unit();
    const facts: (Fact | null)[] = [
      p.bhk ? { label: 'Bedrooms', value: `${p.bhk} BHK` } : null,
      p.bathrooms ? { label: 'Bathrooms', value: String(p.bathrooms) } : null,
      p.builtUpArea ? { label: 'Built-up area', value: `${number.format(p.builtUpArea)} ${unit}` } : null,
      p.carpetArea ? { label: 'Carpet area', value: `${number.format(p.carpetArea)} ${unit}` } : null,
      p.plotArea ? { label: 'Plot area', value: `${number.format(p.plotArea)} ${unit}` } : null,
      p.floorNumber !== null ? { label: 'Floor', value: this.floorText(p) } : null,
      p.furnishing ? { label: 'Furnishing', value: furnishingLabel(p.furnishing) } : null,
      p.facing ? { label: 'Facing', value: facingLabel(p.facing) } : null,
    ];
    return facts.filter((f): f is Fact => f !== null).slice(0, 8);
  });

  /** Full specification table. */
  protected readonly details = computed<Fact[]>(() => {
    const p = this.property();
    if (!p) return [];
    const unit = this.unit();
    const parking = [
      p.coveredParking ? `${p.coveredParking} covered` : '',
      p.openParking ? `${p.openParking} open` : '',
    ].filter(Boolean).join(', ');
    const rows: [string, string | null][] = [
      ['Property code', p.propertyCode],
      ['Property type', p.parentCategory ? `${p.category.name} (${p.parentCategory.name})` : p.category.name],
      ['Availability', statusLabel(p.status)],
      ['Price', `${formatPrice(p.price)}${p.isNegotiable ? ' (negotiable)' : ''}`],
      ['Bedrooms', p.bhk ? `${p.bhk} BHK` : null],
      ['Bathrooms', p.bathrooms?.toString() ?? null],
      ['Balconies', p.balconies?.toString() ?? null],
      ['Floor', p.floorNumber !== null ? this.floorText(p) : null],
      ['Total floors', p.totalFloors?.toString() ?? null],
      ['Carpet area', p.carpetArea ? `${number.format(p.carpetArea)} ${unit}` : null],
      ['Built-up area', p.builtUpArea ? `${number.format(p.builtUpArea)} ${unit}` : null],
      ['Plot area', p.plotArea ? `${number.format(p.plotArea)} ${unit}` : null],
      ['Furnishing', p.furnishing ? furnishingLabel(p.furnishing) : null],
      ['Facing', p.facing ? facingLabel(p.facing) : null],
      ['Parking', parking || null],
    ];
    return rows.filter(([, v]) => v).map(([label, value]) => ({ label, value: value! }));
  });

  protected readonly legal = computed<Fact[]>(() => {
    const p = this.property();
    if (!p) return [];
    const rows: [string, string | null][] = [
      ['RERA number', p.reraNumber],
      ['Ownership', p.ownershipType ? ownershipLabel(p.ownershipType) : null],
      ['Approvals', p.approvalDetails],
    ];
    return rows.filter(([, v]) => v).map(([label, value]) => ({ label, value: value! }));
  });

  /** Google Maps embed: exact pin when coordinates are set, else the address. */
  protected readonly mapUrl = computed<SafeResourceUrl | null>(() => {
    const p = this.property();
    if (!p) return null;
    const url =
      p.latitude !== null && p.longitude !== null
        ? mapEmbedUrl(p.latitude, p.longitude)
        : `https://maps.google.com/maps?q=${encodeURIComponent(this.mapQuery(p))}&z=14&output=embed`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  protected readonly mapsLink = computed(() => {
    const p = this.property();
    if (!p) return '';
    const q = p.latitude !== null && p.longitude !== null ? `${p.latitude},${p.longitude}` : this.mapQuery(p);
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  });

  protected readonly pageUrl = computed(() => environment.siteUrl + this.path());
  protected readonly share = computed(() => shareLinks(this.path(), this.property()?.title ?? 'Property for sale'));

  protected readonly phone = computed(() => this.site.setting('Phone'));
  protected readonly phoneHref = computed(() => (this.phone() ? `tel:${this.phone().replace(/[^\d+]/g, '')}` : null));
  protected readonly whatsappHref = computed(() => {
    const waNumber = this.site.setting('WhatsAppNumber');
    const p = this.property();
    if (!waNumber || !p) return null;
    return whatsappLink(`Hi, I'm interested in ${p.title} (${p.propertyCode}): ${this.pageUrl()}`, waNumber);
  });

  protected readonly copied = signal(false);

  // ---- Enquiry form -------------------------------------------------------------

  protected readonly enquiryTypes = ENQUIRY_TYPES;
  protected readonly enquiryType = signal<EnquiryType>('General');
  protected readonly today = today();
  protected readonly sending = signal(false);
  protected readonly sent = signal(false);
  protected readonly enquiryError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9\s\-()]{7,20}$/)]],
    email: ['', [Validators.email, Validators.maxLength(200)]],
    message: ['', Validators.maxLength(2000)],
    visitDate: [''],
    website: [''], // honeypot, hidden from people
  });

  constructor() {
    // (Re)load when the slug changes, e.g. when opening a similar property.
    effect((onCleanup) => {
      const slug = this.slug();
      this.reloadToken();
      const sub = untracked(() => {
        this.state.set('loading');
        this.resetEnquiry();
        return this.api.getProperty(slug).subscribe({
          next: (property) => {
            this.property.set(property);
            this.state.set('ready');
            this.applySeo(property);
          },
          error: (err: HttpErrorResponse) => {
            this.property.set(null);
            if (err.status === 404) {
              this.state.set('not-found');
              if (this.responseInit) this.responseInit.status = 404;
              this.seo.set({ title: 'Property not found', path: this.path(), noIndex: true });
            } else {
              this.state.set('error');
            }
          },
        });
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  protected retry(): void {
    this.reloadToken.update((n) => n + 1);
  }

  protected openViewer(kind: 'gallery' | 'floor-plans', start: number): void {
    const images = kind === 'gallery' ? this.gallery() : this.floorPlans();
    this.viewer.set({ images: images.map((i) => ({ url: i.url, caption: i.caption })), start });
  }

  /** Grid placement of each mosaic photo, depending on how many there are. */
  protected mosaicClass(index: number): string {
    const count = this.mosaic().length;
    if (index === 0) return count === 1 ? 'col-span-4 row-span-2' : 'col-span-4 row-span-2 sm:col-span-2';
    const hidden = 'hidden sm:block ';
    if (count === 2) return hidden + 'col-span-2 row-span-2';
    if (count === 3) return hidden + 'col-span-2';
    if (count === 4) return hidden + (index === 1 ? 'col-span-2' : 'col-span-1');
    return hidden + 'col-span-1';
  }

  protected async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.pageUrl());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      /* clipboard blocked: the visitor can still use the share buttons */
    }
  }

  protected setEnquiryType(type: EnquiryType): void {
    this.enquiryType.set(type);
    this.enquiryError.set(null);
  }

  protected isInvalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  protected submitEnquiry(): void {
    const p = this.property();
    if (!p || this.sending()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const type = this.enquiryType();
    this.sending.set(true);
    this.enquiryError.set(null);
    this.api
      .createEnquiry({
        propertyId: p.id,
        fullName: v.fullName.trim(),
        phone: v.phone.trim(),
        email: v.email.trim() || null,
        message: v.message.trim() || null,
        type,
        preferredVisitDate: type === 'SiteVisit' && v.visitDate ? v.visitDate : null,
        website: v.website,
      })
      .subscribe({
        next: () => {
          this.sending.set(false);
          this.sent.set(true);
          // Pre-fill the next enquiry / contact form on this device.
          saveVisitorDetails({ fullName: v.fullName.trim(), phone: v.phone.trim(), email: v.email.trim() });
        },
        error: (err) => {
          this.sending.set(false);
          this.enquiryError.set(
            err.status === 429 ? 'You have sent several enquiries already. Please try again in a few minutes.' : apiErrorMessage(err),
          );
        },
      });
  }

  protected resetEnquiry(): void {
    this.sent.set(false);
    this.enquiryError.set(null);
    this.form.reset();
    // Details remembered from an earlier enquiry (browser only; null during server rendering).
    const visitor = loadVisitorDetails();
    if (visitor) this.form.patchValue(visitor);
  }

  // ---- Helpers ------------------------------------------------------------------

  private floorText(p: PropertyDetail): string {
    const floor = p.floorNumber === 0 ? 'Ground' : p.floorNumber! < 0 ? `Basement ${-p.floorNumber!}` : String(p.floorNumber);
    return p.totalFloors ? `${floor} of ${p.totalFloors}` : floor;
  }

  private mapQuery(p: PropertyDetail): string {
    return [p.address, p.locality.name, p.city.name, p.stateName, p.pincode].filter(Boolean).join(', ');
  }

  private applySeo(p: PropertyDetail): void {
    const where = `${p.locality.name}, ${p.city.name}`;
    const specs = [p.bhk ? `${p.bhk} BHK` : '', p.category.name.toLowerCase()].filter(Boolean).join(' ');
    const fallback = `${p.title}: ${specs} for sale in ${where} at ${formatPrice(p.price)}.` + (p.description ? ` ${p.description}` : '');
    const description = (p.metaDescription || fallback).replace(/\s+/g, ' ').trim();
    const shortDescription = description.length > 160 ? description.slice(0, 157).trimEnd() + '…' : description;
    this.seo.set({
      title: p.metaTitle || `${p.title} in ${where}`,
      description: shortDescription,
      image: this.gallery()[0]?.url,
      path: this.path(),
      type: 'article',
      jsonLd: graph(propertySchema(p, this.path(), shortDescription), breadcrumbSchema(this.crumbs())),
    });
  }
}
