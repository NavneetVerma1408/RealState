import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule],
  template: `
    <section class="container-page grid gap-10 py-14 lg:grid-cols-2">
      <div>
        <h1 class="font-display text-3xl font-bold text-slate-900">Contact Us</h1>
        <p class="mt-3 text-slate-600">Talk to our sales team about any property.</p>
        <!-- TODO: phone, email, address and map from Website Settings -->
      </div>

      <form class="card space-y-4 p-6" [formGroup]="form" (ngSubmit)="submit()">
        <div>
          <label class="form-label" for="fullName">Full name</label>
          <input id="fullName" class="form-input" formControlName="fullName" />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="form-label" for="phone">Phone</label>
            <input id="phone" class="form-input" formControlName="phone" inputmode="tel" />
          </div>
          <div>
            <label class="form-label" for="email">Email</label>
            <input id="email" class="form-input" formControlName="email" type="email" />
          </div>
        </div>
        <div>
          <label class="form-label" for="message">Message</label>
          <textarea id="message" class="form-input" rows="4" formControlName="message"></textarea>
        </div>
        <button type="submit" class="btn-primary w-full" [disabled]="form.invalid">Send message</button>
      </form>
    </section>
  `,
})
export class Contact {
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{7,20}$/)]],
    email: ['', Validators.email],
    message: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  constructor() {
    inject(SeoService).set({
      title: 'Contact Us',
      description: 'Get in touch with our property sales team by phone, email or WhatsApp.',
      path: '/contact-us',
    });
  }

  protected submit(): void {
    // TODO: POST to /api/contact once the endpoint exists.
    console.log('Contact form', this.form.getRawValue());
  }
}
