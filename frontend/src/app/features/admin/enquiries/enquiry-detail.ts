import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { environment } from '../../../../environments/environment';
import {
  ENQUIRY_STATUSES,
  Enquiry,
  EnquiryStatus,
  enquiryStatusLabel,
  enquiryStatusTone,
  enquiryTypeLabel,
} from '../../../core/models/enquiry.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage, formatPhone, telHref, timeAgo, whatsappHref } from '../../../core/utils/api.utils';
import { MediaUrlPipe } from '../../../shared/pipes/media-url.pipe';
import { PricePipe } from '../../../shared/pipes/price.pipe';

/** Enquiry details and follow-up (status, visit date, notes). Shown inside a modal. */
@Component({
  selector: 'app-enquiry-detail',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, MediaUrlPipe, PricePipe],
  template: `
    @if (loadError()) {
      <p class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{{ loadError() }}</p>
    } @else if (enquiry(); as e) {
      <!-- Summary line -->
      <div class="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <span class="rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset" [class]="tone(e.status)">{{ statusLabel(e.status) }}</span>
        <span class="font-medium text-slate-800">{{ typeLabel(e.type) }}</span>
        <span>·</span>
        <span [title]="(e.createdAt | date: 'd MMM y, h:mm a') ?? ''">Received {{ ago(e.createdAt) }}</span>
        @if (e.source) {
          <span>· via {{ e.source }}</span>
        }
        <span class="ml-auto text-xs text-slate-400">#{{ e.id }}</span>
      </div>

      <div class="mt-5 grid gap-4 md:grid-cols-2">
        <!-- Customer -->
        <section class="rounded-xl border border-slate-200 p-4">
          <h3 class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Customer</h3>
          <p class="mt-2 font-semibold text-slate-900">{{ e.customer.fullName }}</p>
          <p class="text-sm text-slate-600">{{ phone(e.customer.phone) }}</p>
          @if (e.customer.email) {
            <p class="text-sm text-slate-600">{{ e.customer.email }}</p>
          }
          <div class="mt-3 flex flex-wrap gap-2">
            <a [href]="tel(e.customer.phone)" class="contact-btn">Call</a>
            <a [href]="whatsapp()" target="_blank" rel="noopener" class="contact-btn">WhatsApp</a>
            @if (e.customer.email) {
              <a [href]="mailto()" class="contact-btn">Email</a>
            }
          </div>
          <a [routerLink]="['/admin/customers']" [queryParams]="{ open: e.customer.id }" class="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">
            {{ e.customer.enquiryCount === 1 ? 'Customer profile' : 'Customer profile · ' + e.customer.enquiryCount + ' enquiries' }} →
          </a>
        </section>

        <!-- Property -->
        <section class="rounded-xl border border-slate-200 p-4">
          <h3 class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Property</h3>
          <div class="mt-2 flex gap-3">
            @if (e.property.coverImageUrl) {
              <img [src]="e.property.coverImageUrl | mediaUrl" alt="" class="size-16 shrink-0 rounded-lg object-cover" />
            } @else {
              <div class="grid size-16 shrink-0 place-items-center rounded-lg bg-slate-100 text-[10px] text-slate-400">No photo</div>
            }
            <div class="min-w-0">
              <p class="font-semibold text-slate-900">{{ e.property.title }}</p>
              <p class="text-sm text-slate-600">{{ e.property.propertyCode }} · {{ e.property.price | price }}</p>
              <p class="text-sm text-slate-500">{{ e.property.localityName }}, {{ e.property.cityName }}</p>
            </div>
          </div>
          @if (e.property.isDeleted) {
            <p class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">This property has since been deleted.</p>
          } @else {
            <div class="mt-3 flex flex-wrap gap-3 text-sm font-medium">
              @if (e.property.isPublished) {
                <a [href]="siteUrl + '/property/' + e.property.slug" target="_blank" rel="noopener" class="text-brand-700 hover:underline">View on website ↗</a>
              }
              <a [routerLink]="['/admin/properties', e.property.id, 'edit']" class="text-brand-700 hover:underline">Edit property</a>
            </div>
          }
        </section>
      </div>

      @if (e.message) {
        <section class="mt-4">
          <h3 class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Message</h3>
          <blockquote class="mt-2 rounded-xl border-l-4 border-brand-300 bg-slate-50 px-4 py-3 text-sm whitespace-pre-line text-slate-700">{{ e.message }}</blockquote>
        </section>
      }

      <!-- Follow-up -->
      <form class="mt-6 space-y-4 border-t border-slate-200 pt-5" [formGroup]="form" (ngSubmit)="save()">
        <div>
          <span class="form-label">Status</span>
          <div class="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Status">
            @for (s of statuses; track s.value) {
              <button
                type="button"
                role="radio"
                class="rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ring-inset"
                [class]="form.controls.status.value === s.value ? s.tone + ' ring-2' : 'bg-white text-slate-500 ring-slate-200 hover:text-slate-800'"
                [attr.aria-checked]="form.controls.status.value === s.value"
                (click)="setStatus(s.value)"
              >
                {{ s.label }}
              </button>
            }
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <div>
            <label class="form-label" for="ed-visit">Site visit date</label>
            <input id="ed-visit" type="date" class="form-input" formControlName="preferredVisitDate" />
            @if (needsVisitDate()) {
              <p class="mt-1 text-xs text-amber-700">Add the visit date.</p>
            }
          </div>
          <div>
            <label class="form-label" for="ed-notes">Internal notes</label>
            <textarea id="ed-notes" rows="3" class="form-input" formControlName="adminNotes" placeholder="Call outcome, budget, next steps… (not visible to the customer)"></textarea>
          </div>
        </div>

        @if (saveError()) {
          <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{{ saveError() }}</p>
        }

        <div class="flex flex-wrap items-center justify-between gap-3">
          <button type="button" class="text-sm font-medium text-red-600 hover:underline disabled:opacity-50" [disabled]="busy()" (click)="remove()">Delete enquiry</button>
          <div class="flex items-center gap-3">
            @if (saved()) {
              <span class="text-sm text-emerald-700" role="status">Saved ✓</span>
            }
            @if (e.updatedAt) {
              <span class="hidden text-xs text-slate-400 sm:inline">Updated {{ ago(e.updatedAt) }}</span>
            }
            <button type="submit" class="btn-primary" [disabled]="busy() || form.pristine || form.invalid">{{ busy() ? 'Saving…' : 'Save changes' }}</button>
          </div>
        </div>
      </form>
    } @else {
      <div class="space-y-3" aria-busy="true">
        <div class="h-5 w-1/2 animate-pulse rounded bg-slate-100"></div>
        <div class="grid gap-4 md:grid-cols-2">
          <div class="h-36 animate-pulse rounded-xl bg-slate-100"></div>
          <div class="h-36 animate-pulse rounded-xl bg-slate-100"></div>
        </div>
      </div>
    }
  `,
  styles: `
    .contact-btn {
      display: inline-flex;
      align-items: center;
      border-radius: 0.5rem;
      border: 1px solid #e2e8f0;
      padding: 0.3rem 0.75rem;
      font-size: 0.8125rem;
      font-weight: 500;
      color: #334155;
      transition: all 150ms;
    }
    .contact-btn:hover {
      border-color: #78bba9;
      color: #1d5347;
    }
  `,
})
export class EnquiryDetail {
  readonly enquiryId = input.required<number>();
  readonly changed = output<Enquiry>();
  readonly deleted = output<void>();

  private readonly api = inject(AdminApi);
  private readonly fb = inject(FormBuilder);

  protected readonly enquiry = signal<Enquiry | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly saveError = signal<string | null>(null);

  protected readonly statuses = ENQUIRY_STATUSES;
  protected readonly statusLabel = enquiryStatusLabel;
  protected readonly typeLabel = enquiryTypeLabel;
  protected readonly tone = enquiryStatusTone;
  protected readonly tel = telHref;
  protected readonly phone = formatPhone;
  protected readonly ago = (value: string) => timeAgo(value);
  protected readonly siteUrl = environment.siteUrl;

  protected readonly form = this.fb.group({
    status: this.fb.nonNullable.control<EnquiryStatus>('New', Validators.required),
    preferredVisitDate: this.fb.nonNullable.control(''),
    adminNotes: this.fb.nonNullable.control('', Validators.maxLength(2000)),
  });

  private readonly formStatus = signal<EnquiryStatus>('New');
  private readonly formVisitDate = signal('');
  protected readonly needsVisitDate = computed(() => this.formStatus() === 'SiteVisitScheduled' && !this.formVisitDate());

  protected readonly whatsapp = computed(() => {
    const e = this.enquiry();
    if (!e) return '';
    const first = e.customer.fullName.split(' ')[0];
    return whatsappHref(e.customer.phone, `Hi ${first}, thank you for your enquiry about ${e.property.title} (${e.property.propertyCode}).`);
  });

  protected readonly mailto = computed(() => {
    const e = this.enquiry();
    if (!e?.customer.email) return '';
    const subject = encodeURIComponent(`Your enquiry: ${e.property.title} (${e.property.propertyCode})`);
    return `mailto:${e.customer.email}?subject=${subject}`;
  });

  constructor() {
    this.form.controls.status.valueChanges.subscribe((v) => this.formStatus.set(v));
    this.form.controls.preferredVisitDate.valueChanges.subscribe((v) => this.formVisitDate.set(v));

    effect(() => {
      const id = this.enquiryId();
      untracked(() => this.load(id));
    });
  }

  private load(id: number): void {
    this.enquiry.set(null);
    this.loadError.set(null);
    this.api.getEnquiry(id).subscribe({
      next: (e) => this.apply(e),
      error: (err) => this.loadError.set(err.status === 404 ? 'This enquiry no longer exists.' : apiErrorMessage(err)),
    });
  }

  private apply(e: Enquiry): void {
    this.enquiry.set(e);
    this.form.reset({ status: e.status, preferredVisitDate: e.preferredVisitDate ?? '', adminNotes: e.adminNotes ?? '' });
  }

  protected setStatus(status: EnquiryStatus): void {
    this.form.controls.status.setValue(status);
    this.form.markAsDirty();
    this.saved.set(false);
  }

  protected save(): void {
    const e = this.enquiry();
    if (!e || this.form.invalid) return;
    const v = this.form.getRawValue();
    this.busy.set(true);
    this.saveError.set(null);
    this.api
      .updateEnquiry(e.id, { status: v.status, preferredVisitDate: v.preferredVisitDate || null, adminNotes: v.adminNotes.trim() || null })
      .subscribe({
        next: (updated) => {
          this.busy.set(false);
          this.apply(updated);
          this.saved.set(true);
          setTimeout(() => this.saved.set(false), 2500);
          this.changed.emit(updated);
        },
        error: (err) => {
          this.busy.set(false);
          this.saveError.set(apiErrorMessage(err));
        },
      });
  }

  protected remove(): void {
    const e = this.enquiry();
    if (!e || !confirm(`Delete this enquiry from ${e.customer.fullName}? This cannot be undone.`)) return;
    this.busy.set(true);
    this.api.deleteEnquiry(e.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.deleted.emit();
      },
      error: (err) => {
        this.busy.set(false);
        this.saveError.set(apiErrorMessage(err));
      },
    });
  }
}
