import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import {
  AdminCityOption,
  AdminLocalityOption,
  AdminProperty,
  AmenityOption,
  Category,
  SavePropertyRequest,
} from '../../../../core/models/admin.models';
import {
  AREA_UNITS,
  AreaUnit,
  FACING_OPTIONS,
  FURNISHING_OPTIONS,
  FacingDirection,
  FurnishingStatus,
  OWNERSHIP_OPTIONS,
  OwnershipType,
  PROPERTY_STATUSES,
  PropertyStatus,
} from '../../../../core/models/property.models';
import { AdminApi } from '../../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../../core/utils/api.utils';
import { AmenityIconComponent } from '../../../../shared/components/amenity-icon/amenity-icon';
import { SelectField, SelectOption } from '../../../../shared/components/select/select';
import { PricePipe } from '../../../../shared/pipes/price.pipe';
import { PropertyImages } from './property-images';

/** Add / edit property. Photos are managed on the edit page once the property exists. */
@Component({
  selector: 'app-property-form',
  imports: [ReactiveFormsModule, RouterLink, PricePipe, PropertyImages, SelectField, AmenityIconComponent],
  templateUrl: './property-form.html',
})
export class PropertyForm {
  /** Route param of /admin/properties/:id/edit (absent on /admin/properties/new). */
  readonly id = input<string>();

  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statuses = PROPERTY_STATUSES;
  protected readonly furnishings = FURNISHING_OPTIONS;
  protected readonly facings = FACING_OPTIONS;
  protected readonly ownerships = OWNERSHIP_OPTIONS;
  protected readonly areaUnits = AREA_UNITS;

  protected readonly categories = signal<Category[]>([]);
  protected readonly cities = signal<AdminCityOption[]>([]);
  protected readonly localities = signal<AdminLocalityOption[]>([]);

  protected readonly categoryOptions = computed<SelectOption<number>[]>(() =>
    this.categories().map((c) => ({ value: c.id, label: c.name, indent: c.parentId !== null, hint: c.isActive ? undefined : 'Inactive' })),
  );
  protected readonly cityOptions = computed<SelectOption<number>[]>(() =>
    this.cities().map((c) => ({ value: c.id, label: c.name, hint: c.isActive ? c.stateName : `${c.stateName} · Inactive` })),
  );
  protected readonly localityOptions = computed<SelectOption<number>[]>(() =>
    this.localities().map((l) => ({ value: l.id, label: l.name, hint: l.isActive ? undefined : 'Inactive' })),
  );
  protected readonly amenities = signal<AmenityOption[]>([]);

  protected readonly property = signal<AdminProperty | null>(null);
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly saved = signal<string | null>(null);

  protected readonly form = this.fb.group({
    // Basic
    title: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(200)]),
    propertyCode: this.fb.nonNullable.control('', Validators.maxLength(30)),
    categoryId: this.fb.control<number | null>(null, Validators.required),
    description: this.fb.nonNullable.control('', Validators.maxLength(8000)),
    // Price & visibility
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    isNegotiable: this.fb.nonNullable.control(false),
    status: this.fb.nonNullable.control<PropertyStatus>('Available'),
    isPublished: this.fb.nonNullable.control(true),
    isFeatured: this.fb.nonNullable.control(false),
    // Location
    cityId: this.fb.control<number | null>(null, Validators.required),
    localityId: this.fb.control<number | null>(null, Validators.required),
    address: this.fb.nonNullable.control('', Validators.maxLength(500)),
    latitude: this.fb.control<number | null>(null, [Validators.min(-90), Validators.max(90)]),
    longitude: this.fb.control<number | null>(null, [Validators.min(-180), Validators.max(180)]),
    // Specifications
    bhk: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(50)]),
    bathrooms: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(50)]),
    balconies: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(50)]),
    floorNumber: this.fb.control<number | null>(null, [Validators.min(-5), Validators.max(300)]),
    totalFloors: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(300)]),
    // Area
    carpetArea: this.fb.control<number | null>(null, Validators.min(0)),
    builtUpArea: this.fb.control<number | null>(null, Validators.min(0)),
    plotArea: this.fb.control<number | null>(null, Validators.min(0)),
    areaUnit: this.fb.nonNullable.control<AreaUnit>('SqFt'),
    // Features
    furnishing: this.fb.control<FurnishingStatus | null>(null),
    coveredParking: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(100)]),
    openParking: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(100)]),
    facing: this.fb.control<FacingDirection | null>(null),
    amenityIds: this.fb.nonNullable.control<number[]>([]),
    // Legal
    reraNumber: this.fb.nonNullable.control('', Validators.maxLength(100)),
    ownershipType: this.fb.control<OwnershipType | null>(null),
    approvalDetails: this.fb.nonNullable.control('', Validators.maxLength(1000)),
    // SEO
    slug: this.fb.nonNullable.control('', Validators.maxLength(120)),
    metaTitle: this.fb.nonNullable.control('', Validators.maxLength(70)),
    metaDescription: this.fb.nonNullable.control('', Validators.maxLength(170)),
  });

  /** True while the form is filled from a loaded property, so the city change keeps its locality. */
  private patching = false;

  /** Set when we arrive here right after creating the property (read during route activation). */
  private readonly justCreated = !!this.router.getCurrentNavigation()?.extras.state?.['created'];

  constructor() {
    this.form.controls.cityId.valueChanges.pipe(takeUntilDestroyed()).subscribe((cityId) => {
      if (!this.patching) this.form.controls.localityId.setValue(null);
      this.loadLocalities(cityId);
    });

    // Load the lookups, then the property when editing (re-runs if the route id changes).
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id ? Number(id) : null));
    });
  }

  protected isInvalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  protected hasAmenity(id: number): boolean {
    return this.form.controls.amenityIds.value.includes(id);
  }

  protected toggleAmenity(id: number, checked: boolean): void {
    const current = this.form.controls.amenityIds.value;
    this.form.controls.amenityIds.setValue(checked ? [...current, id] : current.filter((a) => a !== id));
    this.form.markAsDirty();
  }

  protected save(): void {
    this.saved.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please fill in the required fields marked in red.');
      return;
    }

    const body = this.toRequest();
    const current = this.property();
    this.saving.set(true);
    this.error.set(null);

    (current ? this.api.updateProperty(current.id, body) : this.api.createProperty(body)).subscribe({
      next: (saved) => {
        this.saving.set(false);
        if (current) {
          this.fill(saved);
          this.saved.set('Property saved.');
        } else {
          // Continue on the edit page, where photos can be uploaded.
          this.router.navigate(['/admin/properties', saved.id, 'edit'], { state: { created: true } });
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  private load(id: number | null): void {
    this.loading.set(true);
    this.error.set(null);
    this.saved.set(id && this.justCreated ? 'Property created. Now add photos below.' : null);

    forkJoin({
      categories: this.api.getCategories(),
      cities: this.api.getCityOptions(),
      amenities: this.api.getAmenityOptions(),
    }).subscribe({
      next: ({ categories, cities, amenities }) => {
        this.categories.set(categories);
        this.cities.set(cities);
        this.amenities.set(amenities);

        if (!id) {
          this.loading.set(false);
          return;
        }
        this.api.getProperty(id).subscribe({
          next: (property) => {
            this.fill(property);
            this.loading.set(false);
          },
          error: (err) => {
            this.loading.set(false);
            this.error.set(apiErrorMessage(err, 'Property not found.'));
          },
        });
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  private fill(p: AdminProperty): void {
    this.property.set(p);
    this.patching = true;
    this.form.reset({
      title: p.title,
      propertyCode: p.propertyCode,
      categoryId: p.categoryId,
      description: p.description ?? '',
      price: p.price,
      isNegotiable: p.isNegotiable,
      status: p.status,
      isPublished: p.isPublished,
      isFeatured: p.isFeatured,
      cityId: p.cityId,
      localityId: p.localityId,
      address: p.address ?? '',
      latitude: p.latitude,
      longitude: p.longitude,
      bhk: p.bhk,
      bathrooms: p.bathrooms,
      balconies: p.balconies,
      floorNumber: p.floorNumber,
      totalFloors: p.totalFloors,
      carpetArea: p.carpetArea,
      builtUpArea: p.builtUpArea,
      plotArea: p.plotArea,
      areaUnit: p.areaUnit,
      furnishing: p.furnishing,
      coveredParking: p.coveredParking,
      openParking: p.openParking,
      facing: p.facing,
      amenityIds: p.amenityIds,
      reraNumber: p.reraNumber ?? '',
      ownershipType: p.ownershipType,
      approvalDetails: p.approvalDetails ?? '',
      slug: p.slug,
      metaTitle: p.metaTitle ?? '',
      metaDescription: p.metaDescription ?? '',
    });
    this.patching = false;
  }

  private loadLocalities(cityId: number | null): void {
    this.localities.set([]);
    if (!cityId) return;
    this.api
      .getLocalityOptions(cityId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (localities) => {
          if (this.form.controls.cityId.value === cityId) this.localities.set(localities);
        },
      });
  }

  private toRequest(): SavePropertyRequest {
    const v = this.form.getRawValue();
    const text = (s: string) => s.trim() || null;
    return {
      ...v,
      propertyCode: text(v.propertyCode),
      title: v.title.trim(),
      description: text(v.description),
      categoryId: v.categoryId!,
      price: v.price!,
      cityId: v.cityId!,
      localityId: v.localityId!,
      address: text(v.address),
      reraNumber: text(v.reraNumber),
      approvalDetails: text(v.approvalDetails),
      slug: text(v.slug),
      metaTitle: text(v.metaTitle),
      metaDescription: text(v.metaDescription),
    };
  }
}
