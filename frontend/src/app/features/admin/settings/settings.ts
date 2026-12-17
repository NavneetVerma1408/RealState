import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule } from '@angular/forms';

import { SiteSetting } from '../../../core/models/admin.models';
import { AdminApi } from '../../../core/services/admin-api.service';
import { apiErrorMessage } from '../../../core/utils/api.utils';
import { ImageUpload } from '../../../shared/components/image-upload/image-upload';

type FieldType = 'text' | 'textarea' | 'image' | 'number' | 'email' | 'url';

interface FieldMeta {
  label: string;
  type?: FieldType;
  hint?: string;
  rows?: number;
}

/** Labels and input types for the known setting keys; unknown keys fall back to a text box. */
const FIELDS: Record<string, FieldMeta> = {
  SiteName: { label: 'Site name', hint: 'Shown in the header, footer and browser titles.' },
  Tagline: { label: 'Tagline', type: 'textarea', rows: 2, hint: 'Shown in the footer.' },
  LogoUrl: { label: 'Logo', type: 'image', hint: 'Replaces the site name in the header.' },

  HeroTitle: { label: 'Hero title' },
  HeroSubtitle: { label: 'Hero subtitle', type: 'textarea', rows: 2 },
  HeroImageUrl: { label: 'Hero background image', type: 'image', hint: 'A wide photo (e.g. 1920×900). Leave empty for a plain colour.' },
  CategoriesTitle: { label: 'Categories section title' },
  CategoriesSubtitle: { label: 'Categories section subtitle' },
  FeaturedTitle: { label: 'Featured section title' },
  FeaturedSubtitle: { label: 'Featured section subtitle' },
  FeaturedCount: { label: 'Featured properties shown', type: 'number', hint: '0 hides the section (max 24).' },
  LatestTitle: { label: 'Latest section title' },
  LatestSubtitle: { label: 'Latest section subtitle' },
  LatestCount: { label: 'Latest properties shown', type: 'number', hint: 'Max 24.' },
  LocationsTitle: { label: 'Popular locations title' },
  LocationsSubtitle: { label: 'Popular locations subtitle' },
  CtaTitle: { label: 'Call-to-action title', hint: 'Shown at the bottom of the home page once a phone or WhatsApp number is set.' },
  CtaSubtitle: { label: 'Call-to-action text', type: 'textarea', rows: 2 },

  Phone: { label: 'Phone' },
  Email: { label: 'Email', type: 'email' },
  WhatsAppNumber: { label: 'WhatsApp number', hint: 'International format, e.g. 919876543210. Enables the WhatsApp button.' },
  Address: { label: 'Address', type: 'textarea', rows: 3, hint: 'Write it exactly as on your Google Business Profile.' },
  AddressCity: { label: 'City', hint: 'City of your office, e.g. Ghaziabad. Used by Google for local search results.' },
  AddressState: { label: 'State', hint: 'E.g. Uttar Pradesh.' },
  AddressPincode: { label: 'Pincode' },
  ServiceAreas: { label: 'Areas you serve', type: 'textarea', rows: 2, hint: 'Comma-separated, e.g. "Noida, Greater Noida, Ghaziabad, Gurugram, Delhi". Tells Google where you do business.' },
  GoogleBusinessUrl: { label: 'Google Business Profile link', type: 'url', hint: 'The "Share" link of your business on Google Maps.' },

  FacebookUrl: { label: 'Facebook URL', type: 'url' },
  InstagramUrl: { label: 'Instagram URL', type: 'url' },
  YoutubeUrl: { label: 'YouTube URL', type: 'url' },
  LinkedInUrl: { label: 'LinkedIn URL', type: 'url' },

  AboutTitle: { label: 'Page title', hint: 'Main heading of the About Us page.' },
  AboutSubtitle: { label: 'Introduction', type: 'textarea', rows: 2, hint: 'One or two sentences under the heading; also used as the page description for search engines.' },
  AboutImageUrl: { label: 'Photo', type: 'image', hint: 'Shown next to your story, e.g. your office or team (landscape, about 1200×900).' },
  AboutUsContent: { label: 'Our story', type: 'textarea', rows: 8, hint: 'Leave an empty line between paragraphs.' },
  AboutExperience: { label: 'Years of experience', hint: 'E.g. "12+". Shown with the live property figures; leave empty to hide.' },
  AboutMission: { label: 'Our mission', type: 'textarea', rows: 3 },
  AboutVision: { label: 'Our vision', type: 'textarea', rows: 3 },
  AboutHighlights: {
    label: 'Why choose us',
    type: 'textarea',
    rows: 6,
    hint: 'One point per line as "Title | description", e.g. "Verified listings | Every property is checked before it goes live." Empty lines are ignored.',
  },

  DefaultMetaTitle: {
    label: 'Default meta title',
    hint: 'Home page title in Google results (about 60 characters), e.g. "Buy Flats, Plots & Commercial Property in Noida, Ghaziabad | SY Infinity".',
  },
  DefaultMetaDescription: {
    label: 'Default meta description',
    type: 'textarea',
    rows: 2,
    hint: 'Home page text under the title in Google results (about 150 characters). Mention your cities and property types.',
  },
  GoogleSiteVerification: {
    label: 'Google Search Console verification',
    hint: 'Search Console → Add property → URL prefix → "HTML tag": paste the tag or just its content code.',
  },
  BingSiteVerification: { label: 'Bing Webmaster verification', hint: 'Bing Webmaster Tools → "Meta tag": paste the tag or its content code.' },
};

const GROUP_LABELS: Record<string, string> = {
  General: 'Site',
  Home: 'Home page',
  Contact: 'Contact details',
  Social: 'Social links',
  About: 'About Us page',
  Content: 'Page content',
  Seo: 'SEO',
};

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule, ImageUpload],
  template: `
    <h1 class="text-2xl font-semibold text-slate-900">Website Settings</h1>
    <p class="text-sm text-slate-500">Site name and logo, home page texts and images, contact details, social links and SEO.</p>

    @if (loading()) {
      <p class="mt-8 text-slate-500">Loading…</p>
    } @else {
      <form [formGroup]="form" (ngSubmit)="save()" class="mt-6 space-y-6">
        @if (error()) {
          <p class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error() }}</p>
        }
        @if (saved()) {
          <p class="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700" role="status">Settings saved. The website shows the changes on the next page load.</p>
        }

        @for (group of groups(); track group.name) {
          <section class="card space-y-4 p-6">
            <h2 class="font-semibold text-slate-900">{{ group.label }}</h2>
            <div class="grid gap-4 md:grid-cols-2">
              @for (f of group.fields; track f.key) {
                <div [class]="f.type === 'textarea' || f.type === 'image' ? 'md:col-span-2' : ''">
                  @switch (f.type) {
                    @case ('image') {
                      <span class="form-label">{{ f.label }}</span>
                      <app-image-upload [formControlName]="f.key" folder="site" [previewClass]="f.key === 'HeroImageUrl' ? 'w-48' : ''" />
                    }
                    @case ('textarea') {
                      <label class="form-label" [for]="'s-' + f.key">{{ f.label }}</label>
                      <textarea [id]="'s-' + f.key" class="form-input" [rows]="f.rows ?? 3" [formControlName]="f.key"></textarea>
                    }
                    @default {
                      <label class="form-label" [for]="'s-' + f.key">{{ f.label }}</label>
                      <input
                        [id]="'s-' + f.key"
                        class="form-input"
                        [type]="f.type === 'number' ? 'number' : f.type"
                        [attr.min]="f.type === 'number' ? 0 : null"
                        [attr.max]="f.type === 'number' ? 24 : null"
                        [formControlName]="f.key"
                      />
                    }
                  }
                  @if (f.hint) {
                    <p class="mt-1 text-xs text-slate-500">{{ f.hint }}</p>
                  }
                </div>
              }
            </div>
          </section>
        }

        <div class="sticky -bottom-4 -mx-4 -mb-4 flex sm:-bottom-6 sm:-mb-6 justify-end border-t border-slate-200 bg-slate-100/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
          <button type="submit" class="btn-primary" [disabled]="saving() || form.pristine">{{ saving() ? 'Saving…' : 'Save settings' }}</button>
        </div>
      </form>
    }
  `,
})
export class Settings {
  private readonly api = inject(AdminApi);

  protected readonly settings = signal<SiteSetting[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = new FormRecord<FormControl<string>>({});

  protected readonly groups = computed(() => {
    const groups: { name: string; label: string; fields: (FieldMeta & { key: string; type: FieldType })[] }[] = [];
    for (const s of this.settings()) {
      let group = groups.find((g) => g.name === s.group);
      if (!group) {
        group = { name: s.group, label: GROUP_LABELS[s.group] ?? s.group, fields: [] };
        groups.push(group);
      }
      const meta = FIELDS[s.key] ?? { label: s.key };
      group.fields.push({ ...meta, key: s.key, type: meta.type ?? 'text' });
    }
    return groups;
  });

  constructor() {
    this.api.getSettings().subscribe({
      next: (settings) => {
        this.apply(settings);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected save(): void {
    const values: Record<string, string> = {};
    for (const [key, control] of Object.entries(this.form.controls)) {
      // Number inputs give numbers (or null when cleared); the API stores strings.
      values[key] = control.value === null || control.value === undefined ? '' : String(control.value);
    }

    this.saving.set(true);
    this.saved.set(false);
    this.error.set(null);
    this.api.updateSettings(values).subscribe({
      next: (settings) => {
        this.saving.set(false);
        this.saved.set(true);
        this.apply(settings);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }

  private apply(settings: SiteSetting[]): void {
    for (const s of settings) {
      const value = s.value ?? '';
      const control = this.form.controls[s.key];
      if (control) control.setValue(value);
      else this.form.addControl(s.key, new FormControl(value, { nonNullable: true }));
    }
    this.form.markAsPristine();
    this.settings.set(settings);
  }
}
