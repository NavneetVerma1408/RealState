import { Component, computed, inject, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  AdminEnquiryType,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  Enquiry,
  EnquiryStatus,
  PropertyOption,
} from '../../../core/models/enquiry.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { SelectField, SelectOption } from '../../../shared/components/select/select';

/** Logs an enquiry received by phone, WhatsApp, walk-in etc. The customer is matched on phone or created. */
@Component({
  selector: 'app-enquiry-create',
  imports: [ReactiveFormsModule, SelectField],
  template: `
    <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div>
        <label class="form-label" for="ec-property">Property *</label>
        <app-select
          inputId="ec-property"
          formControlName="propertyId"
          [placeholder]="propertiesLoading() ? 'Loading properties…' : 'Search by code or title'"
          [searchable]="true"
          [options]="propertyOptions()"
          [invalid]="isInvalid('propertyId')"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="form-label" for="ec-name">Customer name *</label>
          <input id="ec-name" class="form-input" formControlName="fullName" [class.border-red-400]="isInvalid('fullName')" />
        </div>
        <div>
          <label class="form-label" for="ec-phone">Phone *</label>
          <input id="ec-phone" class="form-input" type="tel" formControlName="phone" [class.border-red-400]="isInvalid('phone')" />
        </div>
        <div>
          <label class="form-label" for="ec-email">Email</label>
          <input id="ec-email" class="form-input" type="email" formControlName="email" [class.border-red-400]="isInvalid('email')" />
        </div>
      </div>
      <p class="-mt-2 text-xs text-slate-500">If this phone number belongs to an existing customer, the enquiry is added to their history.</p>

      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="form-label" for="ec-type">Request</label>
          <app-select inputId="ec-type" formControlName="type" [options]="typeOptions" />
        </div>
        <div>
          <label class="form-label" for="ec-source">Received via</label>
          <app-select inputId="ec-source" formControlName="source" [options]="sourceOptions" />
        </div>
        <div>
          <label class="form-label" for="ec-status">Status</label>
          <app-select inputId="ec-status" formControlName="status" [options]="statusOptions" />
        </div>
      </div>

      @if (showVisitDate()) {
        <div class="sm:w-56">
          <label class="form-label" for="ec-visit">Site visit date</label>
          <input id="ec-visit" class="form-input" type="date" formControlName="preferredVisitDate" />
        </div>
      }

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="form-label" for="ec-message">Customer's request</label>
          <textarea id="ec-message" class="form-input" rows="3" formControlName="message" placeholder="What did they ask for?"></textarea>
        </div>
        <div>
          <label class="form-label" for="ec-notes">Internal notes</label>
          <textarea id="ec-notes" class="form-input" rows="3" formControlName="adminNotes" placeholder="Budget, timeline, next steps…"></textarea>
        </div>
      </div>

      @if (error()) {
        <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{{ error() }}</p>
      }

      <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <button type="button" class="btn-outline" (click)="cancelled.emit()">Cancel</button>
        <button type="submit" class="btn-primary" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Add enquiry' }}</button>
      </div>
    </form>
  `,
})
export class EnquiryCreate {
  readonly created = output<Enquiry>();
  readonly cancelled = output<void>();

  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly propertiesLoading = signal(true);
  private readonly properties = signal<PropertyOption[]>([]);

  protected readonly propertyOptions = computed<SelectOption<number>[]>(() =>
    this.properties().map((p) => ({
      value: p.id,
      label: `${p.propertyCode} · ${p.title}`,
      hint: p.isPublished ? `${p.localityName}, ${p.cityName}` : 'Draft',
    })),
  );
  protected readonly typeOptions: SelectOption<AdminEnquiryType>[] = ENQUIRY_TYPES;
  protected readonly statusOptions: SelectOption<EnquiryStatus>[] = ENQUIRY_STATUSES;
  protected readonly sourceOptions: SelectOption<string>[] = ENQUIRY_SOURCES.map((s) => ({ value: s, label: s }));

  protected readonly form = this.fb.group({
    propertyId: this.fb.control<number | null>(null, Validators.required),
    fullName: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]),
    phone: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/^\+?[0-9\s\-()]{7,20}$/)]),
    email: this.fb.nonNullable.control('', [Validators.email, Validators.maxLength(200)]),
    type: this.fb.nonNullable.control<AdminEnquiryType>('General'),
    source: this.fb.nonNullable.control('Phone'),
    status: this.fb.nonNullable.control<EnquiryStatus>('New'),
    preferredVisitDate: this.fb.nonNullable.control(''),
    message: this.fb.nonNullable.control('', Validators.maxLength(2000)),
    adminNotes: this.fb.nonNullable.control('', Validators.maxLength(2000)),
  });

  private readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  private readonly status = toSignal(this.form.controls.status.valueChanges, { initialValue: this.form.controls.status.value });
  protected readonly showVisitDate = computed(
    () => this.type() === 'SiteVisit' || this.status() === 'SiteVisitScheduled' || this.status() === 'SiteVisitDone',
  );

  constructor() {
    this.api.getPropertyOptions().subscribe({
      next: (p) => {
        this.properties.set(p);
        this.propertiesLoading.set(false);
      },
      error: (err) => {
        this.propertiesLoading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected isInvalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Fill in the property, the customer name and a valid phone number.');
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.api
      .createEnquiry({
        propertyId: v.propertyId!,
        fullName: v.fullName.trim(),
        phone: v.phone.trim(),
        email: v.email.trim() || null,
        type: v.type,
        status: v.status,
        source: v.source,
        preferredVisitDate: this.showVisitDate() && v.preferredVisitDate ? v.preferredVisitDate : null,
        message: v.message.trim() || null,
        adminNotes: v.adminNotes.trim() || null,
      })
      .subscribe({
        next: (enquiry) => {
          this.saving.set(false);
          this.created.emit(enquiry);
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(apiErrorMessage(err));
        },
      });
  }
}
