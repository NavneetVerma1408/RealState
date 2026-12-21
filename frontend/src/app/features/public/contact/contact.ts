import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

import { PublicApi } from '../../../core/services/public-api.service';
import { SeoService } from '../../../core/services/seo.service';
import { SiteService } from '../../../core/services/site.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { whatsappLink } from '../../../core/utils/share.utils';
import { loadVisitorDetails, saveVisitorDetails } from '../../../core/utils/visitor.utils';
import { SelectField, SelectOption } from '../../../shared/components/select/select';

const SUBJECTS = ['Buying a property', 'Selling or listing my property', 'Site visit', 'Home loan or documents', 'Something else'];

/** Contact Us: details and map from Website Settings, and a message form (POST /api/contact). */
@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, RouterLink, SelectField],
  template: `
    <section class="border-b border-slate-200 bg-gradient-to-b from-brand-50/60 to-white">
      <div class="container-page py-10 sm:py-14">
        <nav class="flex items-center gap-1.5 text-sm text-slate-500" aria-label="Breadcrumb">
          <a routerLink="/" class="hover:text-brand-700">Home</a>
          <span aria-hidden="true">/</span>
          <span class="font-medium text-slate-700" aria-current="page">Contact Us</span>
        </nav>
        <h1 class="mt-3 font-display text-3xl font-bold text-slate-900 sm:text-4xl">Contact Us</h1>
        <p class="mt-2 max-w-2xl text-slate-600">
          Questions about a property, a site visit or selling your home? Send us a message and our team will get back to you.
        </p>
      </div>
    </section>

    <section class="container-page grid gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <!-- Contact details -->
      <div class="space-y-4">
        @if (contact().phone) {
          <a [href]="contact().phoneHref" class="contact-card">
            <span class="icon">
              <svg class="size-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" /></svg>
            </span>
            <span><span class="label">Call us</span><span class="value">{{ contact().phone }}</span></span>
          </a>
        }
        @if (contact().whatsappHref) {
          <a [href]="contact().whatsappHref" target="_blank" rel="noopener" class="contact-card">
            <span class="icon wa">
              <svg class="size-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.03c-.24.69-1.42 1.32-1.96 1.37-.5.05-1.13.07-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.65.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.32-.29.49-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.69-.17 1.37Z" /></svg>
            </span>
            <span><span class="label">WhatsApp</span><span class="value">Chat with us</span></span>
          </a>
        }
        @if (contact().email) {
          <a [href]="'mailto:' + contact().email" class="contact-card">
            <span class="icon">
              <svg class="size-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" /></svg>
            </span>
            <span><span class="label">Email</span><span class="value">{{ contact().email }}</span></span>
          </a>
        }
        @if (contact().address) {
          <div class="contact-card">
            <span class="icon">
              <svg class="size-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" /></svg>
            </span>
            <span><span class="label">Visit our office</span><span class="value font-normal whitespace-pre-line">{{ contact().address }}</span></span>
          </div>
          @if (mapUrl(); as url) {
            <iframe [src]="url" title="Office location" class="h-64 w-full rounded-2xl border border-slate-200" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
          }
        }
      </div>

      <!-- Form -->
      <div class="card p-6 sm:p-8">
        @if (sent()) {
          <div class="py-10 text-center" role="status">
            <div class="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <svg class="size-7" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
            </div>
            <h2 class="mt-4 text-xl font-semibold text-slate-900">Thank you, {{ sentName() }}!</h2>
            <p class="mt-2 text-slate-600">We have received your message and will get back to you shortly.</p>
            <div class="mt-6 flex flex-wrap justify-center gap-3">
              <a routerLink="/properties" class="btn-primary">Browse properties</a>
              <button type="button" class="btn-outline" (click)="reset()">Send another message</button>
            </div>
          </div>
        } @else {
          <h2 class="text-xl font-semibold text-slate-900">Send us a message</h2>
          <p class="mt-1 text-sm text-slate-500">We usually reply within one working day.</p>

          <form class="mt-6 space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="form-label" for="c-name">Full name *</label>
                <input id="c-name" class="form-input" formControlName="fullName" autocomplete="name" [class.border-red-400]="isInvalid('fullName')" />
                @if (isInvalid('fullName')) {
                  <p class="mt-1 text-xs text-red-600">Enter your name.</p>
                }
              </div>
              <div>
                <label class="form-label" for="c-phone">Phone *</label>
                <input id="c-phone" class="form-input" type="tel" inputmode="tel" formControlName="phone" autocomplete="tel" [class.border-red-400]="isInvalid('phone')" />
                @if (isInvalid('phone')) {
                  <p class="mt-1 text-xs text-red-600">Enter a valid phone number.</p>
                }
              </div>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="form-label" for="c-email">Email</label>
                <input id="c-email" class="form-input" type="email" formControlName="email" autocomplete="email" [class.border-red-400]="isInvalid('email')" />
                @if (isInvalid('email')) {
                  <p class="mt-1 text-xs text-red-600">Enter a valid email address.</p>
                }
              </div>
              <div>
                <label class="form-label" for="c-subject">Subject</label>
                <app-select inputId="c-subject" formControlName="subject" placeholder="Choose a topic" [options]="subjects" />
              </div>
            </div>
            <div>
              <label class="form-label" for="c-message">Message *</label>
              <textarea id="c-message" class="form-input" rows="5" formControlName="message" placeholder="How can we help?" [class.border-red-400]="isInvalid('message')"></textarea>
              @if (isInvalid('message')) {
                <p class="mt-1 text-xs text-red-600">Write a short message (at least 5 characters).</p>
              }
            </div>
            <!-- Honeypot: hidden from people and screen readers; bots tend to fill every field. -->
            <div class="absolute -left-[9999px]" aria-hidden="true">
              <label for="c-website">Website</label>
              <input id="c-website" type="text" tabindex="-1" autocomplete="off" formControlName="website" />
            </div>

            @if (error()) {
              <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{{ error() }}</p>
            }
            <button type="submit" class="btn-primary w-full sm:w-auto" [disabled]="sending()">{{ sending() ? 'Sending…' : 'Send message' }}</button>
          </form>
        }
      </div>
    </section>
  `,
  styles: `
    .contact-card {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      border-radius: 1rem;
      border: 1px solid #e2e8f0;
      background: white;
      padding: 1rem 1.25rem;
      transition: all 150ms;
    }
    a.contact-card:hover {
      border-color: #78bba9;
      box-shadow: 0 4px 12px rgb(15 23 42 / 0.06);
    }
    .icon {
      display: grid;
      width: 2.75rem;
      height: 2.75rem;
      flex-shrink: 0;
      place-items: center;
      border-radius: 9999px;
      background: #eef6f4;
      color: #236757;
    }
    .icon.wa {
      background: rgb(37 211 102 / 0.12);
      color: #1da851;
    }
    .label {
      display: block;
      font-size: 0.8125rem;
      color: #64748b;
    }
    .value {
      display: block;
      font-weight: 600;
      color: #0f172a;
    }
  `,
})
export class Contact {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PublicApi);
  private readonly site = inject(SiteService);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly subjects: SelectOption<string>[] = SUBJECTS.map((s) => ({ value: s, label: s }));
  protected readonly sending = signal(false);
  protected readonly sent = signal(false);
  protected readonly sentName = signal('');
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9\s\-()]{7,20}$/)]],
    email: ['', [Validators.email, Validators.maxLength(200)]],
    subject: this.fb.control<string | null>(null),
    message: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(2000)]],
    website: [''],
  });

  protected readonly contact = computed(() => {
    const s = this.site.settings();
    const phone = s['Phone'] || '';
    const whatsapp = s['WhatsAppNumber'] || '';
    return {
      phone,
      phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
      whatsappHref: whatsapp ? whatsappLink('Hi, I have a question about a property.', whatsapp) : '',
      email: s['Email'] || '',
      address: s['Address'] || '',
    };
  });

  /** Office map from the address in Website Settings (Google Maps embed, no API key). */
  protected readonly mapUrl = computed<SafeResourceUrl | null>(() => {
    const address = this.contact().address;
    if (!address) return null;
    const url = `https://maps.google.com/maps?q=${encodeURIComponent(address.replace(/\s+/g, ' '))}&z=15&output=embed`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  constructor() {
    inject(SeoService).set({
      title: 'Contact Us',
      description: 'Get in touch with our property team by phone, WhatsApp, email or the contact form.',
      path: '/contact-us',
      pageType: 'ContactPage',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Contact Us', path: '/contact-us' },
      ],
    });
    // Pre-fill details remembered from an earlier enquiry (browser only, after hydration).
    afterNextRender(() => {
      const v = loadVisitorDetails();
      if (v) this.form.patchValue(v);
    });
  }

  protected isInvalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected submit(): void {
    if (this.sending()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.sending.set(true);
    this.error.set(null);
    this.api
      .sendContactMessage({
        fullName: v.fullName.trim(),
        phone: v.phone.trim(),
        email: v.email.trim() || null,
        subject: v.subject,
        message: v.message.trim(),
        website: v.website,
      })
      .subscribe({
        next: () => {
          this.sending.set(false);
          this.sent.set(true);
          this.sentName.set(v.fullName.trim().split(' ')[0]);
          saveVisitorDetails({ fullName: v.fullName.trim(), phone: v.phone.trim(), email: v.email.trim() });
        },
        error: (err) => {
          this.sending.set(false);
          this.error.set(
            err.status === 429 ? 'You have sent several messages already. Please try again in a few minutes.' : apiErrorMessage(err),
          );
        },
      });
  }

  protected reset(): void {
    this.sent.set(false);
    this.form.reset();
    const v = loadVisitorDetails();
    if (v) this.form.patchValue(v);
  }
}
